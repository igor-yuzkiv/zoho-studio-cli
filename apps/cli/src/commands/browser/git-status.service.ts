import type { GitChange, GitChangeStatus, GitCommit, GitState } from './browser.types'

/** Runs git in a folder; tests pass a fake that answers with recorded output. */
export type GitRunner = (args: string[], cwd: string) => Promise<{ exitCode: number; stdout: string }>

export const systemGitRunner: GitRunner = async (args, cwd) => {
    if (!Bun.which('git')) {
        return { exitCode: 127, stdout: '' }
    }

    const child = Bun.spawn(['git', ...args], { cwd, stdin: 'ignore', stdout: 'pipe', stderr: 'ignore' })
    const stdout = await new Response(child.stdout).text()

    return { exitCode: await child.exited, stdout }
}

const fieldSeparator = '\x1f'

export async function readGitState(projectPath: string, git: GitRunner = systemGitRunner): Promise<GitState> {
    const prefix = await git(['rev-parse', '--show-prefix'], projectPath)

    if (prefix.exitCode !== 0) {
        return { available: false }
    }

    const status = await git(
        ['status', '--porcelain=v2', '--branch', '--untracked-files=all', '-z', '--', '.'],
        projectPath
    )

    if (status.exitCode !== 0) {
        return { available: false }
    }

    return { available: true, ...parseGitStatus(status.stdout, prefix.stdout.trim()) }
}

export async function readGitLog(
    projectPath: string,
    { skip, limit }: { skip: number; limit: number },
    git: GitRunner = systemGitRunner
): Promise<GitCommit[]> {
    const format = ['%H', '%h', '%s', '%an', '%cI'].join(fieldSeparator)
    const log = await git(['log', `--skip=${skip}`, `-n${limit}`, `--format=${format}`, '--', '.'], projectPath)

    if (log.exitCode !== 0) {
        return []
    }

    // Without an upstream nothing counts as unpushed: there is nowhere to push to yet.
    const unpushed = await git(['rev-list', '@{upstream}..HEAD'], projectPath)
    const unpushedHashes = new Set(unpushed.exitCode === 0 ? unpushed.stdout.split('\n').filter(Boolean) : [])

    return parseGitLog(log.stdout, unpushedHashes)
}

/**
 * Reads `git status --porcelain=v2 --branch -z`. Paths in it are relative to the repository root;
 * `prefix` is the project's folder inside the repository, so paths come back relative to the project.
 */
export function parseGitStatus(output: string, prefix = ''): Omit<Extract<GitState, { available: true }>, 'available'> {
    const records = output.split('\0')
    let branch: string | null = null
    let upstream: string | null = null
    let ahead = 0
    let behind = 0
    const changes: GitChange[] = []

    for (let index = 0; index < records.length; index++) {
        const record = records[index]!

        if (record.startsWith('# branch.head ')) {
            const head = record.slice('# branch.head '.length)
            branch = head === '(detached)' ? null : head
        } else if (record.startsWith('# branch.upstream ')) {
            upstream = record.slice('# branch.upstream '.length)
        } else if (record.startsWith('# branch.ab ')) {
            const [, aheadText, behindText] = /\+(\d+) -(\d+)/.exec(record) ?? []
            ahead = Number(aheadText ?? 0)
            behind = Number(behindText ?? 0)
        } else if (record.startsWith('1 ') || record.startsWith('u ')) {
            const fields = record.split(' ')
            const fieldCount = record.startsWith('1 ') ? 8 : 10
            changes.push({ status: statusOf(fields[1]!), path: fields.slice(fieldCount).join(' ') })
        } else if (record.startsWith('2 ')) {
            changes.push({ status: 'R', path: record.split(' ').slice(9).join(' ') })
            // A rename is followed by its original path as a separate record.
            index++
        } else if (record.startsWith('? ')) {
            changes.push({ status: 'U', path: record.slice(2) })
        }
    }

    return {
        branch,
        upstream,
        ahead,
        behind,
        changes: changes.map((change) => ({ ...change, path: change.path.slice(prefix.length) })),
    }
}

function statusOf(xy: string): GitChangeStatus {
    if (xy.includes('D')) return 'D'
    if (xy[0] === 'A') return 'A'
    return 'M'
}

export function parseGitLog(output: string, unpushedHashes: Set<string>): GitCommit[] {
    return output
        .split('\n')
        .filter(Boolean)
        .map((line) => {
            const [hash = '', shortHash = '', subject = '', author = '', date = ''] = line.split(fieldSeparator)
            return { hash, shortHash, subject, author, date, pushed: !unpushedHashes.has(hash) }
        })
}
