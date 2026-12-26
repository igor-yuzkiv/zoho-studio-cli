import { afterEach, describe, expect, test } from 'bun:test'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import type { LogPage } from '@/commands/browser/browser.types'
import { readLogPage, type LogQuery } from '@/commands/browser/log-reader.service'

let projectPath: string | null = null

afterEach(async () => {
    if (projectPath) {
        await rm(projectPath, { recursive: true, force: true })
        projectPath = null
    }
})

/** One daily file per key; the first line of a file is its oldest. */
async function writeLogs(linesByDay: Record<string, string[]>) {
    projectPath = await mkdtemp(join(tmpdir(), 'zoho-studio-log-'))

    for (const [day, lines] of Object.entries(linesByDay)) {
        await Bun.write(join(projectPath, `logs/cli-${day}.log`), lines.join('\n') + '\n')
    }

    return join(projectPath, 'logs/cli.log')
}

const line = (message: string, fields: Record<string, unknown> = {}) =>
    JSON.stringify({ level: 30, time: 1_700_000_000_000, pid: 1, hostname: 'h', command: 'cmd', msg: message, ...fields })

const messages = (page: LogPage) => page.entries.map(({ message }) => message)

describe('readLogPage', () => {
    test('pages through the entries newest first, across the days', async () => {
        const logFilePath = await writeLogs({
            '2026-12-25': [line('a'), line('b'), line('c')],
            '2026-12-26': [line('d'), line('e')],
        })

        const first = await readLogPage(logFilePath, { before: null, limit: 3 })
        const last = await readLogPage(logFilePath, { before: first.nextCursor, limit: 3 })

        expect(messages(first)).toEqual(['e', 'd', 'c'])
        expect(messages(last)).toEqual(['b', 'a'])
        expect(last.nextCursor).toBeNull()
        expect(first.filePath).toEndWith('logs/cli-2026-12-26.log')
    })

    test('continues from the cursor after new lines were appended', async () => {
        const logFilePath = await writeLogs({ '2026-12-26': [line('a'), line('b')] })
        const first = await readLogPage(logFilePath, { before: null, limit: 1 })
        await writeFile(join(projectPath!, 'logs/cli-2026-12-26.log'), `${line('c')}\n`, { flag: 'a' })

        expect(messages(await readLogPage(logFilePath, { before: first.nextCursor, limit: 5 }))).toEqual(['a'])
    })

    test('has no next page when the last entry exactly fills the page', async () => {
        const logFilePath = await writeLogs({ '2026-12-26': [line('a'), line('b')] })

        expect((await readLogPage(logFilePath, { before: null, limit: 2 })).nextCursor).toBeNull()
    })

    test('filters by minimum level, command and run, also across pages', async () => {
        const logFilePath = await writeLogs({
            '2026-12-25': [line('old error', { level: 50, runId: 'r1' })],
            '2026-12-26': [
                line('info', { runId: 'r2' }),
                line('warning', { level: 40, command: 'other', runId: 'r2' }),
                line('error', { level: 50, runId: 'r2' }),
            ],
        })
        const read = (query: Partial<LogQuery>) => readLogPage(logFilePath, { before: null, limit: 10, ...query })

        expect(messages(await read({ minLevel: 'warn' }))).toEqual(['error', 'warning', 'old error'])
        expect(messages(await read({ command: 'other' }))).toEqual(['warning'])
        expect(messages(await read({ runId: 'r1' }))).toEqual(['old error'])

        const first = await read({ minLevel: 'error', limit: 1 })
        expect(messages(first)).toEqual(['error'])
        expect(messages(await read({ minLevel: 'error', limit: 1, before: first.nextCursor }))).toEqual(['old error'])
    })

    test('names every command of the log on the first page only', async () => {
        const logFilePath = await writeLogs({
            '2026-12-25': [line('a', { command: 'login' })],
            '2026-12-26': [line('b'), line('c')],
        })
        const first = await readLogPage(logFilePath, { before: null, limit: 1 })

        expect(first.commands).toEqual(['cmd', 'login'])
        expect((await readLogPage(logFilePath, { before: first.nextCursor, limit: 1 })).commands).toBeNull()
    })

    test('names the level and keeps the other fields as details', async () => {
        const logFilePath = await writeLogs({
            '2026-12-26': [JSON.stringify({ level: 50, time: 0, pid: 1, hostname: 'h', msg: 'boom', apiName: 'x' })],
        })

        const { entries } = await readLogPage(logFilePath, { before: null, limit: 10 })

        expect(entries[0]).toMatchObject({ level: 'error', message: 'boom', command: null, runId: null })
        expect(entries[0]?.details).toEqual({ apiName: 'x' })
    })

    test('shows a broken line as it is', async () => {
        const logFilePath = await writeLogs({ '2026-12-26': ['{"level":30,"msg":"cut'] })

        expect(messages(await readLogPage(logFilePath, { before: null, limit: 10 }))).toEqual(['{"level":30,"msg":"cut'])
    })

    test('reads an absent log as empty and leaves out the single file of earlier versions', async () => {
        const logFilePath = await writeLogs({})
        await Bun.write(logFilePath, `${line('from before daily files')}\n`)

        expect(await readLogPage(logFilePath, { before: null, limit: 10 })).toMatchObject({
            entries: [],
            nextCursor: null,
            commands: [],
        })
    })
})
