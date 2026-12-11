import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import tasks from './tasks.json'

const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
        model: { type: 'string', default: 'sonnet' },
        concurrency: { type: 'string', default: '4' },
        force: { type: 'boolean', default: false },
    },
})

const runDir = positionals[0]
if (!runDir) throw new Error('usage: bun judge.ts <run-dir> [--model sonnet]')

function judgePrompt(question: string, facts: string[], answer: string) {
    return `You grade an answer about Zoho Deluge against reference facts taken from the official documentation.

Question:
${question}

Reference facts:
${facts.map((fact, index) => `${index + 1}. ${fact}`).join('\n')}

Answer to grade:
<answer>
${answer}
</answer>

For each reference fact decide:
- "present" — the answer states it, in any wording;
- "missing" — the answer does not mention it;
- "contradicted" — the answer states something incompatible with it.

Judge only against the reference facts; do not use your own knowledge of Deluge.
Reply with JSON only, no prose and no code fence:
{"facts": [{"n": 1, "verdict": "present", "note": "<short reason>"}, ...]}`
}

const files = (await readdir(runDir)).filter((name) => name.endsWith('.jsonl'))
const queue = [...files]

async function judge(file: string) {
    const target = join(runDir!, file.replace(/\.jsonl$/, '.judge.json'))
    if (!values.force && (await Bun.file(target).exists())) return

    const [taskId] = file.split('.')
    const task = tasks.find((candidate) => candidate.id === taskId)
    if (!task) return
    const lines = (await readFile(join(runDir!, file), 'utf8')).split('\n').filter(Boolean).map((line) => JSON.parse(line))
    const answer = String(lines.find((line) => line.type === 'result')?.result ?? '')

    const proc = Bun.spawn(
        [
            'claude', '-p', judgePrompt(task.prompt, task.facts, answer),
            '--setting-sources', '',
            '--strict-mcp-config',
            '--no-session-persistence',
            '--tools', '',
            '--model', values.model,
            '--output-format', 'json',
        ],
        // The judge must not see a project either; a run directory has no CLAUDE.md.
        { cwd: runDir, stdout: 'pipe', stderr: 'pipe' },
    )
    const output = JSON.parse(await new Response(proc.stdout).text())
    const text = String(output.result).replace(/^```(json)?\s*|\s*```$/g, '')
    const verdicts = JSON.parse(text)
    await writeFile(target, JSON.stringify({ ...verdicts, costUsd: output.total_cost_usd }, null, 2))
    console.log(`judged ${file}`)
}

await Promise.all(
    Array.from({ length: Number(values.concurrency) }, async () => {
        for (let file = queue.shift(); file; file = queue.shift()) {
            try {
                await judge(file)
            } catch (error) {
                console.error(`failed ${file}: ${error}`)
            }
        }
    }),
)
