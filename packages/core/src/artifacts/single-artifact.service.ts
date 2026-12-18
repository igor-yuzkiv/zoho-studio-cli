import { readdir } from 'node:fs/promises'
import { join } from 'node:path'

import { resolveArtifactFileName, resolveArtifactPath } from './artifacts.service'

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
