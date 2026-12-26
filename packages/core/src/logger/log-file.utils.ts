import { readdirSync, rmSync } from 'node:fs'
import { basename, dirname, extname, join } from 'node:path'

/** A file whose day is further back than this is deleted. */
export const keptLogDaysCount = 14

export type DailyLogFile = {
    /** `YYYY-MM-DD`, the local day its lines were written on. */
    day: string
    path: string
}

/** `logs/zoho-studio-cli.log` on December 26, 2026 is `logs/zoho-studio-cli-2026-12-26.log`. */
export function resolveDailyLogFilePath(logFilePath: string, date: Date = new Date()): string {
    const extension = extname(logFilePath)

    return join(dirname(logFilePath), `${basename(logFilePath, extension)}-${toLocalDay(date)}${extension}`)
}

/** Newest day first. A file without a day in its name is not one of them. */
export function listDailyLogFiles(logFilePath: string): DailyLogFile[] {
    const directoryPath = dirname(logFilePath)
    const extension = extname(logFilePath)
    const prefix = `${basename(logFilePath, extension)}-`

    return readDirectoryNames(directoryPath)
        .filter((name) => name.startsWith(prefix) && name.endsWith(extension))
        .map((name) => ({
            day: name.slice(prefix.length, name.length - extension.length),
            path: join(directoryPath, name),
        }))
        .filter(({ day }) => /^\d{4}-\d{2}-\d{2}$/.test(day))
        .sort((left, right) => right.day.localeCompare(left.day))
}

export function removeOldLogFiles(logFilePath: string, today: Date = new Date()): void {
    const oldestKeptDay = toLocalDay(
        new Date(today.getFullYear(), today.getMonth(), today.getDate() - keptLogDaysCount)
    )

    for (const { day, path } of listDailyLogFiles(logFilePath)) {
        if (day < oldestKeptDay) {
            rmSync(path, { force: true })
        }
    }
}

function toLocalDay(date: Date): string {
    const pad = (value: number) => String(value).padStart(2, '0')

    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function readDirectoryNames(directoryPath: string): string[] {
    try {
        return readdirSync(directoryPath)
    } catch {
        return []
    }
}
