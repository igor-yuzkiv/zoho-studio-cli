import { listDailyLogFiles, resolveDailyLogFilePath } from '@zoho-studio/core'

import type { LogEntry, LogLevel, LogPage } from './browser.types'

const levelNames: Record<number, LogLevel> = {
    10: 'trace',
    20: 'debug',
    30: 'info',
    40: 'warn',
    50: 'error',
    60: 'fatal',
}

const levelOrder = Object.values(levelNames)

export type LogQuery = {
    /** The `nextCursor` of the previous page; null for the newest entries. */
    before: string | null
    limit: number
    /** Entries of this level and the more severe ones. */
    minLevel?: LogLevel | null
    command?: string | null
    runId?: string | null
}

/**
 * Reads the project log newest first, a page at a time, through its daily files. The CLI appends one
 * pino JSON object per line, so a day and a line number are a stable cursor while the files only grow.
 */
export async function readLogPage(logFilePath: string, query: LogQuery): Promise<LogPage> {
    const files = listDailyLogFiles(logFilePath)
    const filePath = files[0]?.path ?? resolveDailyLogFilePath(logFilePath)
    const cursor = parseCursor(query.before)
    const commands = new Set<string>()
    const entries: LogEntry[] = []
    let nextCursor: string | null = null

    for (const { day, path } of files) {
        if (cursor && day > cursor.day) {
            continue
        }

        // A file can be deleted as too old between the listing and the read.
        const lines = (await Bun.file(path).text().catch(() => '')).split('\n')
        const end = cursor?.day === day ? Math.min(cursor.line, lines.length) : lines.length

        for (let line = end - 1; line >= 0; line--) {
            const text = lines[line]?.trim()

            if (!text) {
                continue
            }

            const entry = parseLogLine(`${day}:${line}`, text)

            if (entry.command) {
                commands.add(entry.command)
            }

            if (nextCursor || !matchesQuery(entry, query)) {
                continue
            }

            if (entries.length < query.limit) {
                entries.push(entry)
            } else {
                nextCursor = entries.at(-1)!.id
            }
        }

        // Only the first page goes on to the oldest file: it also names every command to filter by.
        if (nextCursor && cursor) {
            break
        }
    }

    return { filePath, entries, nextCursor, commands: cursor ? null : [...commands].sort() }
}

export function isLogLevel(value: string | null): value is LogLevel {
    return (levelOrder as (string | null)[]).includes(value)
}

function parseCursor(before: string | null): { day: string; line: number } | null {
    const [, day, line] = before?.match(/^(\d{4}-\d{2}-\d{2}):(\d+)$/) ?? []

    return day ? { day, line: Number(line) } : null
}

function matchesQuery(entry: LogEntry, { minLevel, command, runId }: LogQuery): boolean {
    return (
        (!minLevel || levelOrder.indexOf(entry.level) >= levelOrder.indexOf(minLevel)) &&
        (!command || entry.command === command) &&
        (!runId || entry.runId === runId)
    )
}

function parseLogLine(id: string, text: string): LogEntry {
    try {
        const { level, time, command, runId, msg, ...details } = JSON.parse(text)

        // Every line of a CLI run carries the same process and machine, so they are noise here.
        delete details.pid
        delete details.hostname

        return {
            id,
            time: typeof time === 'number' ? new Date(time).toISOString() : null,
            level: levelNames[level as number] ?? 'info',
            command: typeof command === 'string' ? command : null,
            runId: typeof runId === 'string' ? runId : null,
            message: typeof msg === 'string' ? msg : '',
            details,
        }
    } catch {
        // A line cut short by a crash is still worth showing as it is.
        return { id, time: null, level: 'info', command: null, runId: null, message: text, details: {} }
    }
}
