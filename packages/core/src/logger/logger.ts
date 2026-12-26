import { appendFileSync, mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

import pino, { type Logger } from 'pino'

import { defaultProjectSettings, getProjectSettings } from '../settings'
import { redactLogLine, serializeLogError } from './log-error.utils'
import { removeOldLogFiles, resolveDailyLogFilePath } from './log-file.utils'
import { getCurrentRun } from './run-context.utils'

// Until a command resolves its project, the default location relative to the current folder is the
// best guess available.
let logFilePath = join(process.cwd(), defaultProjectSettings.logs.file)
let lastWrittenFilePath: string | null = null

// The file is opened per line rather than at import: the CLI is short-lived, so buffered writes
// can be lost at exit, and a command that never logs must not leave an empty folder behind.
function appendLogLine(line: string): void {
    try {
        // Resolved per line: `browser` runs for days, so the day can change between two lines.
        const filePath = resolveDailyLogFilePath(logFilePath)

        mkdirSync(dirname(filePath), { recursive: true })
        appendFileSync(filePath, redactLogLine(line))

        if (filePath !== lastWrittenFilePath) {
            lastWrittenFilePath = filePath
            removeOldLogFiles(logFilePath)
        }
    } catch {
        // A full disk or a read-only folder must not fail the command, nor hide the error being logged.
    }
}

export const logger = pino(
    {
        level: 'debug',
        mixin: () => {
            const run = getCurrentRun()

            return run ? { runId: run.id } : {}
        },
        serializers: { err: serializeLogError },
        formatters: { log: serializeErrorFields },
    },
    { write: appendLogLine }
)

/** An error logged under any key goes through the serializer, not only one under `err`. */
function serializeErrorFields(fields: Record<string, unknown>): Record<string, unknown> {
    return Object.fromEntries(
        Object.entries(fields).map(([key, value]) => [
            key,
            key !== 'err' && value instanceof Error ? serializeLogError(value) : value,
        ])
    )
}

/** Points the shared logger at the project's configured file and tags every entry with `command`. */
export async function createCommandLogger(command: string): Promise<Logger> {
    const { projectPath, settings } = await getProjectSettings()

    logFilePath = resolve(projectPath, settings.logs.file)

    return logger.child({ command })
}
