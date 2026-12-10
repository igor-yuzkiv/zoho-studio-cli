import { readdir, stat } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'

import { resolveWorkspaceDataPath } from '../config'
import { getProjectSettings } from '../settings'
import { createPullChangeRecordId, savePullChangeRecord } from './pull-changes.store'
import type {
    PullChangeItem,
    PullChangeRecord,
    PullChangeSource,
    PullGroupChanges,
    TrackedArtifactGroup,
} from './pull-changes.types'
import type { PullResult } from './pull.types'

/** Artifact path relative to `data/` → a fingerprint of its content. */
type GroupSnapshot = Map<string, string>

export type TrackPullChangesOptions = {
    projectPath: string
    source: PullChangeSource
    command: string
    groups: TrackedArtifactGroup[]
}

export type TrackedPull =
    | { record: PullChangeRecord | null; result: PullResult; error?: undefined }
    | { record: PullChangeRecord | null; result?: undefined; error: unknown }

/**
 * Runs a pull between two snapshots of its groups and saves what changed. A failed pull is
 * recorded too — it may have written part of its files — and its error is handed back, not thrown.
 * The record is a by-product: when a snapshot or the save fails, the pull still runs and its own
 * result or error comes back, with no record.
 */
export async function trackPullChanges(
    { projectPath, source, command, groups }: TrackPullChangesOptions,
    pull: () => Promise<PullResult>
): Promise<TrackedPull> {
    const startedAt = new Date()
    const before = await snapshotArtifactGroups(projectPath, groups).catch(() => null)

    let result: PullResult | undefined
    let error: unknown

    try {
        result = await pull()
    } catch (pullError) {
        error = pullError
    }

    const record = before
        ? await recordPullChanges(projectPath, groups, before, startedAt, source, command, result)
        : null

    return result ? { record, result } : { record, error }
}

async function recordPullChanges(
    projectPath: string,
    groups: TrackedArtifactGroup[],
    before: GroupSnapshot[],
    startedAt: Date,
    source: PullChangeSource,
    command: string,
    result: PullResult | undefined
): Promise<PullChangeRecord | null> {
    try {
        const after = await snapshotArtifactGroups(projectPath, groups)
        const record: PullChangeRecord = {
            id: createPullChangeRecordId(startedAt),
            source,
            command,
            groups: groups.map((group) => group.id),
            status: !result ? 'failed' : result.failedCount > 0 ? 'partial' : 'done',
            startedAt: startedAt.toISOString(),
            finishedAt: new Date().toISOString(),
            changes: groups.map((group, index) => diffGroupSnapshots(group, before[index]!, after[index]!)),
        }

        await savePullChangeRecord(projectPath, record)

        return record
    } catch {
        return null
    }
}

/** The CLI side of `trackPullChanges`: the project is the current one and the command is what was typed. */
export async function trackCliPullChanges(
    group: TrackedArtifactGroup,
    pull: () => Promise<PullResult>
): Promise<PullResult> {
    const { projectPath } = await getProjectSettings()
    const tracked = await trackPullChanges(
        { projectPath, source: 'cli', command: process.argv.slice(2).join(' '), groups: [group] },
        pull
    )

    if (!tracked.result) {
        throw tracked.error
    }

    return tracked.result
}

export function snapshotArtifactGroups(projectPath: string, groups: TrackedArtifactGroup[]): Promise<GroupSnapshot[]> {
    return Promise.all(groups.map((group) => snapshotArtifactGroup(projectPath, group)))
}

async function snapshotArtifactGroup(projectPath: string, group: TrackedArtifactGroup): Promise<GroupSnapshot> {
    const snapshot: GroupSnapshot = new Map()
    const groupPath = join(resolveWorkspaceDataPath(projectPath), group.relativePath)

    if (!(await stat(groupPath).catch(() => null))?.isDirectory()) {
        return snapshot
    }

    for await (const matchedPath of new Bun.Glob(group.artifactPattern).scan({ cwd: groupPath, onlyFiles: true })) {
        const absolutePath = join(groupPath, matchedPath)
        const files = group.artifactOwnsFolder ? await listFolderFiles(dirname(absolutePath)) : [absolutePath]

        snapshot.set(toDataRelativePath(group, matchedPath), await fingerprintFiles(files))
    }

    return snapshot
}

async function listFolderFiles(folderPath: string): Promise<string[]> {
    const entries = await readdir(folderPath, { withFileTypes: true })

    return entries
        .filter((entry) => entry.isFile())
        .map((entry) => join(folderPath, entry.name))
        .sort()
}

/** Streams every file into one hash, so a large artifact never sits in memory whole. */
async function fingerprintFiles(filePaths: string[]): Promise<string> {
    const hasher = new Bun.CryptoHasher('sha1')

    for (const filePath of filePaths) {
        hasher.update(`${basename(filePath)}\0`)

        const reader = Bun.file(filePath).stream().getReader()

        for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
            hasher.update(chunk.value)
        }

        hasher.update('\0')
    }

    return hasher.digest('hex')
}

function diffGroupSnapshots(
    group: TrackedArtifactGroup,
    before: GroupSnapshot,
    after: GroupSnapshot
): PullGroupChanges {
    const changes: PullGroupChanges = { group: group.id, label: group.label, added: [], changed: [], removed: [] }

    for (const [path, fingerprint] of after) {
        const previous = before.get(path)

        if (previous === undefined) {
            changes.added.push(toChangeItem(path))
        } else if (previous !== fingerprint) {
            changes.changed.push(toChangeItem(path))
        }
    }

    for (const path of before.keys()) {
        if (!after.has(path)) {
            changes.removed.push(toChangeItem(path))
        }
    }

    for (const items of [changes.added, changes.changed, changes.removed]) {
        items.sort((left, right) => left.path.localeCompare(right.path))
    }

    return changes
}

function toDataRelativePath(group: TrackedArtifactGroup, matchedPath: string): string {
    return `${group.relativePath}/${matchedPath}`.split('\\').join('/')
}

const metadataSuffix = '.metadata.json'

function toChangeItem(path: string): PullChangeItem {
    const fileName = path.slice(path.lastIndexOf('/') + 1)
    const name = fileName.endsWith(metadataSuffix)
        ? fileName.slice(0, -metadataSuffix.length)
        : fileName.replace(/\.[^.]+$/, '')

    return { name, path }
}
