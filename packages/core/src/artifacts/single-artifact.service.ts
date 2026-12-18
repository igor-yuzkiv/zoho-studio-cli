import { readdir } from 'node:fs/promises'
import { join } from 'node:path'

import type { PullResult } from '../pull/pull.types'
import { resolveArtifactFileName, resolveArtifactPath, writeArtifactJson } from './artifacts.service'

type RecordIdOf = (record: unknown) => unknown

const recordId: RecordIdOf = (record) => (record as { id?: unknown } | null)?.id

/**
 * The file a pull of one record writes to: the file that already holds this id keeps its name;
 * a record pulled for the first time gets a name by the usual rule, next to the files there.
 */
export async function resolveSingleArtifactFileName(
    projectPath: string,
    segments: string[],
    record: { name: string; id: string },
    idOf: RecordIdOf = recordId
): Promise<string> {
    const dirPath = resolveArtifactPath(projectPath, segments)
    const entries = await readdir(dirPath, { withFileTypes: true }).catch(() => [])
    const fileNames = entries.filter((entry) => entry.isFile() && entry.name.endsWith('.json')).map((entry) => entry.name)

    for (const fileName of fileNames) {
        const stored = await Bun.file(join(dirPath, fileName))
            .json()
            .catch(() => null)

        if (String(idOf(stored) ?? '') === record.id) {
            return fileName
        }
    }

    return resolveArtifactFileName(record.name, record.id, new Set(fileNames))
}

/** A pull of one record names it by id alone, so a scope option next to `--id` is a contradiction. */
export function assertSingleArtifactScope(options: { id?: string } & Record<string, unknown>, scopeOption: string): void {
    if (options.id !== undefined && options[scopeOption] !== undefined) {
        throw new Error(`Pass either --id or --${scopeOption}, not both.`)
    }
}

type PulledRecord = { id: string; name?: string; api_name?: string }

export interface SingleArtifactPull<T extends PulledRecord> {
    projectPath: string
    /** The folder of the group, the one a full pull mirrors. */
    segments: string[]
    id: string
    /** What the record is called in messages: `blueprint`, `workflow rule`. */
    label: string
    fetch: (id: string) => Promise<T>
    /** What the file is named after, as in the full pull; the record's `name` by default. */
    nameOf?: (record: T) => string
    describeError: (error: unknown) => string
}

/**
 * Pulls one record of a flat group into its file and leaves the rest of the folder alone: nothing
 * moves to `data/.removed/`. A record Zoho cannot return fails the pull before anything is written.
 */
export async function pullSingleArtifact<T extends PulledRecord>(pull: SingleArtifactPull<T>): Promise<PullResult> {
    let record: T

    try {
        record = await pull.fetch(pull.id)
    } catch (error) {
        throw new Error(`Could not pull the ${pull.label} with id "${pull.id}": ${pull.describeError(error)}`, { cause: error })
    }

    const name = pull.nameOf ? pull.nameOf(record) : String(record.name ?? record.id)
    const fileName = await resolveSingleArtifactFileName(pull.projectPath, pull.segments, { name, id: record.id })
    await writeArtifactJson(pull.projectPath, [...pull.segments, fileName], record)

    return { summary: [`Saved the ${pull.label} ${name}: ${fileName}`], failedCount: 0, removedPaths: [] }
}
