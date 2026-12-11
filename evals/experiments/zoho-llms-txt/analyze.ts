import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import tasks from './tasks.json'

type Verdict = 'present' | 'missing' | 'contradicted'

type Run = {
    task: string
    variant: string
    repeat: string
    llmsTxt: boolean
    delugeMarkdown: boolean
    delugeHtml: boolean
    webSearch: boolean
    memoryOnly: boolean
    factsTotal: number
    factsPresent: number
    factsContradicted: number
    costUsd: number
    seconds: number
}

const runDir = process.argv[2]
const csvOut = process.argv[3]
if (!runDir) throw new Error('usage: bun analyze.ts <run-dir> [runs.csv]')

const runs: Run[] = []
for (const file of (await readdir(runDir)).filter((name) => name.endsWith('.jsonl'))) {
    const [task, variant, repeat] = file.split('.')
    const lines = (await readFile(join(runDir, file), 'utf8')).split('\n').filter(Boolean).map((line) => JSON.parse(line))
    const calls = lines
        .filter((line) => line.type === 'assistant')
        .flatMap((line) => line.message?.content ?? [])
        .filter((block: { type: string }) => block.type === 'tool_use')
    const inputs = calls.map((call: { input: unknown }) => JSON.stringify(call.input)).join(' ')
    const webCalls = calls.filter((call: { name: string }) => call.name === 'WebFetch' || call.name === 'WebSearch' || /curl/.test(JSON.stringify(call)))
    const result = lines.find((line) => line.type === 'result')

    const judgeFile = Bun.file(join(runDir, file.replace(/\.jsonl$/, '.judge.json')))
    const verdicts: Verdict[] = (await judgeFile.exists()) ? (await judgeFile.json()).facts.map((fact: { verdict: Verdict }) => fact.verdict) : []

    runs.push({
        task: task!,
        variant: variant!,
        repeat: repeat!,
        llmsTxt: inputs.includes('llms.txt'),
        // The pages llms.txt links to end in .md; they are hard to find without it.
        delugeMarkdown: /zoho\.com\/deluge\/[^"]*\.md/.test(inputs),
        delugeHtml: /zoho\.com\/deluge\/[^"]*\.html/.test(inputs),
        webSearch: calls.some((call: { name: string }) => call.name === 'WebSearch'),
        memoryOnly: webCalls.length === 0,
        factsTotal: tasks.find((candidate) => candidate.id === task)?.facts.length ?? 0,
        factsPresent: verdicts.filter((verdict) => verdict === 'present').length,
        factsContradicted: verdicts.filter((verdict) => verdict === 'contradicted').length,
        costUsd: result?.total_cost_usd ?? 0,
        seconds: Math.round((result?.duration_ms ?? 0) / 1000),
    })
}

const share = (group: Run[], pick: (run: Run) => boolean) => `${Math.round((group.filter(pick).length / group.length) * 100)}%`
const accuracy = (group: Run[]) => {
    const total = group.reduce((sum, run) => sum + run.factsTotal, 0)
    return `${Math.round((group.reduce((sum, run) => sum + run.factsPresent, 0) / total) * 100)}%`
}
const contradictions = (group: Run[]) => group.reduce((sum, run) => sum + run.factsContradicted, 0)

console.log('| task | variant | runs | llms.txt | memory only | facts present | contradictions |')
console.log('|---|---|---|---|---|---|---|')
for (const [key, group] of [...Map.groupBy(runs, (run) => `${run.task}|${run.variant}`)].sort()) {
    const [task, variant] = key.split('|')
    console.log(`| ${task} | ${variant} | ${group.length} | ${share(group, (run) => run.llmsTxt)} | ${share(group, (run) => run.memoryOnly)} | ${accuracy(group)} | ${contradictions(group)} |`)
}

console.log('\n| variant | runs | llms.txt | memory only | facts present | contradictions | avg cost | avg time |')
console.log('|---|---|---|---|---|---|---|---|')
for (const [variant, group] of Map.groupBy(runs, (run) => run.variant)) {
    const avgCost = group.reduce((sum, run) => sum + run.costUsd, 0) / group.length
    const avgSeconds = group.reduce((sum, run) => sum + run.seconds, 0) / group.length
    console.log(`| ${variant} | ${group.length} | ${share(group, (run) => run.llmsTxt)} | ${share(group, (run) => run.memoryOnly)} | ${accuracy(group)} | ${contradictions(group)} | $${avgCost.toFixed(3)} | ${Math.round(avgSeconds)} s |`)
}

if (csvOut) {
    const columns = Object.keys(runs[0]!) as (keyof Run)[]
    const rows = runs.map((run) => columns.map((column) => (typeof run[column] === 'boolean' ? Number(run[column]) : run[column])).join(','))
    await Bun.write(csvOut, [columns.join(','), ...rows].join('\n') + '\n')
}
