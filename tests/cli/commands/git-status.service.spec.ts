import { afterEach, describe, expect, test } from 'bun:test'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { parseGitLog, parseGitStatus, readGitLog, readGitState } from '@/commands/browser/git-status.service'

import { createTempProject, removeTempProject } from '../../support/temp-project'

describe('parseGitStatus', () => {
    test('reads the branch, ahead and behind, and every kind of change', () => {
        const output = [
            '# branch.oid 0123',
            '# branch.head main',
            '# branch.upstream origin/main',
            '# branch.ab +2 -1',
            '1 .M N... 100644 100644 100644 aaa bbb data/zoho-crm/functions/a/a.deluge',
            '1 A. N... 000000 100644 100644 000 ccc data/new file.json',
            '1 .D N... 100644 100644 000000 ddd ddd data/gone.json',
            '2 R. N... 100644 100644 100644 eee eee R100 data/renamed.json',
            'data/original.json',
            '? notes.md',
            '',
        ].join('\0')

        expect(parseGitStatus(output)).toEqual({
            branch: 'main',
            upstream: 'origin/main',
            ahead: 2,
            behind: 1,
            changes: [
                { status: 'M', path: 'data/zoho-crm/functions/a/a.deluge' },
                { status: 'A', path: 'data/new file.json' },
                { status: 'D', path: 'data/gone.json' },
                { status: 'R', path: 'data/renamed.json' },
                { status: 'U', path: 'notes.md' },
            ],
        })
    })

    test('strips the project folder from paths and has no branch when detached', () => {
        const output = ['# branch.head (detached)', '? projects/acme/data/x.json', ''].join('\0')

        expect(parseGitStatus(output, 'projects/acme/')).toEqual({
            branch: null,
            upstream: null,
            ahead: 0,
            behind: 0,
            changes: [{ status: 'U', path: 'data/x.json' }],
        })
    })
})

describe('parseGitLog', () => {
    test('marks commits the upstream lacks as not pushed', () => {
        const output = [
            'h1\x1fs1\x1ffirst\x1fAnn\x1f2026-12-01T10:00:00+00:00',
            'h2\x1fs2\x1fsecond\x1fBo\x1f2026-11-30T10:00:00+00:00',
            '',
        ].join('\n')

        expect(parseGitLog(output, new Set(['h1']))).toEqual([
            {
                hash: 'h1',
                shortHash: 's1',
                subject: 'first',
                author: 'Ann',
                date: '2026-12-01T10:00:00+00:00',
                pushed: false,
            },
            {
                hash: 'h2',
                shortHash: 's2',
                subject: 'second',
                author: 'Bo',
                date: '2026-11-30T10:00:00+00:00',
                pushed: true,
            },
        ])
    })
})

describe('reading a real repository', () => {
    let projectPath = ''

    afterEach(async () => {
        if (projectPath) await removeTempProject(projectPath)
    })

    const git = async (...args: string[]) => {
        const child = Bun.spawn(['git', ...args], { cwd: projectPath, stdout: 'ignore', stderr: 'ignore' })
        expect(await child.exited).toBe(0)
    }

    test('is unavailable outside a repository', async () => {
        projectPath = await createTempProject()

        expect(await readGitState(projectPath, async () => ({ exitCode: 128, stdout: '' }))).toEqual({
            available: false,
        })
    })

    test('lists uncommitted files and the log of the project', async () => {
        projectPath = await createTempProject()
        await git('init', '-q', '-b', 'main')
        await git('-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'add', '.')
        await git('-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '-qm', 'first')
        await mkdir(join(projectPath, 'data'), { recursive: true })
        await writeFile(join(projectPath, 'data', 'new.json'), '{}')

        const state = await readGitState(projectPath)
        expect(state).toMatchObject({ available: true, branch: 'main', upstream: null, ahead: 0 })
        expect(state.available && state.changes).toEqual([{ status: 'U', path: 'data/new.json' }])

        const log = await readGitLog(projectPath, { skip: 0, limit: 10 })
        expect(log.map((commit) => [commit.subject, commit.author, commit.pushed])).toEqual([['first', 'Test', true]])
    })
})
