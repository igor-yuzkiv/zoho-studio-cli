import { mkdir, readdir, rm } from 'node:fs/promises'
import { join } from 'node:path'

import { resolvePullChangesPath } from '../config'
import type { PullChangeRecord } from './pull-changes.types'

/** Enough history for "what did the last pulls change" without the folder growing forever. */
export const keptPullChangeRecordsCount = 50

const recordExtension = '.json'

export function createPullChangeRecordId(startedAt: Date): string {
    return `${startedAt.toISOString().replace(/[:.]/g, '-')}-${crypto.randomUUID().slice(0, 8)}`
}

export async function savePullChangeRecord(projectPath: string, record: PullChangeRecord): Promise<void> {
    const directoryPath = resolvePullChangesPath(projectPath)

    await mkdir(directoryPath, { recursive: true })
    await Bun.write(join(directoryPath, `${record.id}${recordExtension}`), `${JSON.stringify(record, null, 4)}\n`)

    const staleIds = (await listPullChangeRecordIds(projectPath)).slice(keptPullChangeRecordsCount)

    await Promise.all(staleIds.map((id) => rm(join(directoryPath, `${id}${recordExtension}`), { force: true })))
}

/** Newest first. */
export async function listPullChangeRecords(projectPath: string): Promise<PullChangeRecord[]> {
    const records = await Promise.all(
        (await listPullChangeRecordIds(projectPath)).map((id) => readPullChangeRecord(projectPath, id))
    )

    return records.filter((record): record is PullChangeRecord => record !== null)
}

export async function readPullChangeRecord(projectPath: string, id: string): Promise<PullChangeRecord | null> {
    if (!isRecordId(id)) {
        return null
    }

    const file = Bun.file(join(resolvePullChangesPath(projectPath), `${id}${recordExtension}`))

    if (!(await file.exists())) {
        return null
    }

    return (await file.json().catch(() => null)) as PullChangeRecord | null
}

/** Ids start with the start time, so sorting them by name sorts the runs by time. */
async function listPullChangeRecordIds(projectPath: string): Promise<string[]> {
    const names = await readdir(resolvePullChangesPath(projectPath)).catch(() => [] as string[])

    return names
        .filter((name) => name.endsWith(recordExtension))
        .map((name) => name.slice(0, -recordExtension.length))
        .filter(isRecordId)
        .sort()
        .reverse()
}

/** An id also arrives from a URL, so it must never reach outside the folder. */
function isRecordId(id: string): boolean {
    return /^[\w-]+$/.test(id)
}
