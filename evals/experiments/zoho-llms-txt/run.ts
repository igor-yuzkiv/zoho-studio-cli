import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import tasks from './tasks.json'

const VARIANTS = {
    baseline: undefined,
    hinted: 'For anything about Zoho Deluge, start from https://www.zoho.com/deluge/llms.txt — an index of the Deluge docs as Markdown pages.',
} as const

type Variant = keyof typeof VARIANTS

const { values } = parseArgs({
    options: {
        repeats: { type: 'string', default: '5' },
        variants: { type: 'string', default: 'baseline,hinted' },
        tasks: { type: 'string' },
        model: { type: 'string' },
        concurrency: { type: 'string', default: '3' },
        out: { type: 'string', default: '_tmp/evals/zoho-llms-txt' },
    },
})

const variants = values.variants.split(',') as Variant[]
const selectedTasks = values.tasks ? tasks.filter((task) => values.tasks!.split(',').includes(task.id)) : tasks
const runDir = join(values.out, new Date().toISOString().replace(/[:.]/g, '-'))
await mkdir(runDir, { recursive: true })

const jobs = selectedTasks.flatMap((task) =>
    variants.flatMap((variant) =>
        Array.from({ length: Number(values.repeats) }, (_, repeat) => ({ task, variant, repeat })),
    ),
)

async function runJob({ task, variant, repeat }: (typeof jobs)[number]) {
    // An empty working directory outside the repository, so no CLAUDE.md or project settings are found.
    const cwd = await mkdtemp(join(tmpdir(), 'zoho-llms-eval-'))
    const args = [
        'claude', '-p', task.prompt,
        '--setting-sources', '',
        '--strict-mcp-config',
        '--no-session-persistence',
        '--output-format', 'stream-json', '--verbose',
        '--tools', 'WebFetch,WebSearch,Bash,Read',
        '--allowedTools', 'WebFetch,WebSearch,Bash(curl:*)',
    ]
    if (values.model) args.push('--model', values.model)
    const hint = VARIANTS[variant]
    if (hint) args.push('--append-system-prompt', hint)

    const proc = Bun.spawn(args, { cwd, stdout: 'pipe', stderr: 'pipe' })
    const output = await new Response(proc.stdout).text()
    await proc.exited
    const file = join(runDir, `${task.id}.${variant}.${repeat}.jsonl`)
    await writeFile(file, output)
    console.log(`done ${task.id} ${variant} #${repeat} (exit ${proc.exitCode})`)
}

const queue = [...jobs]
await Promise.all(
    Array.from({ length: Number(values.concurrency) }, async () => {
        for (let job = queue.shift(); job; job = queue.shift()) await runJob(job)
    }),
)

console.log(`\n${jobs.length} runs saved to ${runDir}\nbun evals/experiments/zoho-llms-txt/analyze.ts ${runDir}`)
