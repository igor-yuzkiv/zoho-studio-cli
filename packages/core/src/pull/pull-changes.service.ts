import { readdir, stat } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'

import { resolveWorkspaceDataPath } from '../config'
import { createRunContext, getCurrentRun, redactErrorText, runInContext, type RunContext } from '../logger'
import { getProjectSettings } from '../settings'
import { savePullChangeRecord } from './pull-changes.store'
import type {
    PullChangeItem,
    PullChangeRecord,
    PullChangeStatus,
    PullGroupChanges,
    PullGroupError,
    PullGroupStatus,
    TrackedArtifactGroup,
} from './pull-changes.types'
import type { PullResult } from './pull.types'

/** Artifact path relative to `data/` → a fingerprint of its content. */
type GroupSnapshot = Map<string, string>

type GroupOutcome = { status: PullGroupStatus; errors: PullGroupError[] }

export type TrackPullChangesOptions = {
    projectPath: string
    /** The pull is added to this run's record; `finishPullRun` closes the record. */
    run: RunContext
    group: TrackedArtifactGroup
}

export type TrackedPull = { result: PullResult; error?: undefined } | { result?: undefined; error: unknown }

/** Kept beside the run rather than in it: most runs pull nothing and never have a record. */
const openRecords = new WeakMap<RunContext, { projectPath: string; record: PullChangeRecord }>()

/**
 * Runs a pull between two snapshots of its group and adds what changed to the record of the run,
 * which is saved after every pull: an interrupted preset keeps the groups it got through. A failed
 * pull is recorded too — it may have written part of its files — and its error is handed back, not
 * thrown. The record is a by-product: when a snapshot or the save fails, the pull still runs and its
 * own result or error comes back.
 */
export async function trackPullChanges(
    { projectPath, run, group }: TrackPullChangesOptions,
    pull: () => Promise<PullResult>
): Promise<TrackedPull> {
    const before = await snapshotArtifactGroup(projectPath, group).catch(() => null)

    let tracked: TrackedPull

    try {
        tracked = { result: await pull() }
    } catch (error) {
        tracked = { error }
    }

    if (before) {
        await recordPull(projectPath, run, group, before, describeOutcome(tracked)).catch(() => {})
    }

    return tracked
}

/**
 * Gives the record its final status and returns it; null for a run that recorded no pull. An `error`
 * means the run stopped before its end, even when every pull until then went well.
 */
export async function finishPullRun(run: RunContext, error?: unknown): Promise<PullChangeRecord | null> {
    const open = openRecords.get(run)

    if (!open) {
        return null
    }

    openRecords.delete(run)

    const record = { ...open.record, status: resolveRunStatus(open.record, error) }

    return savePullChangeRecord(open.projectPath, record).then(
        () => record,
        () => null
    )
}

/**
 * The CLI side of `trackPullChanges`: the project is the current one, and the run is the one the
 * command belongs to. Called outside a run, as from a project script, the pull is a run of its own.
 */
export async function trackCliPullChanges(
    group: TrackedArtifactGroup,
    pull: () => Promise<PullResult>
): Promise<PullResult> {
    const { projectPath } = await getProjectSettings()
    const currentRun = getCurrentRun()
    const run = currentRun ?? createRunContext('cli', process.argv.slice(2).join(' '))
    const tracked = await runInContext(run, () => trackPullChanges({ projectPath, run, group }, pull))

    if (!currentRun) {
        await finishPullRun(run)
    }

    if (!tracked.result) {
        throw tracked.error
    }

    return tracked.result
}

async function recordPull(
    projectPath: string,
    run: RunContext,
    group: TrackedArtifactGroup,
    before: GroupSnapshot,
    outcome: GroupOutcome
): Promise<void> {
    const changes = diffGroupSnapshots(group, before, await snapshotArtifactGroup(projectPath, group))
    const previous = openRecords.get(run)?.record
    const record: PullChangeRecord = {
        id: run.id,
        source: run.source,
        command: run.command,
        groups: [...new Set([...(previous?.groups ?? []), group.id])],
        status: 'unfinished',
        startedAt: run.startedAt.toISOString(),
        finishedAt: new Date().toISOString(),
        changes: [...(previous?.changes ?? []), { ...changes, ...outcome }],
    }

    openRecords.set(run, { projectPath, record })
    await savePullChangeRecord(projectPath, record)
}

function describeOutcome({ result, error }: TrackedPull): GroupOutcome {
    if (!result) {
        const message = error instanceof Error ? error.message : String(error)

        return { status: 'failed', errors: [{ name: null, message: redactErrorText(message) }] }
    }

    return {
        status: result.failures.length > 0 ? 'partial' : 'done',
        errors: result.failures.map(({ name, message }) => ({ name, message: redactErrorText(message) })),
    }
}

function resolveRunStatus({ changes }: PullChangeRecord, error: unknown): PullChangeStatus {
    if (error !== undefined || changes.every(({ status }) => status === 'failed')) {
        return 'failed'
    }

    return changes.every(({ status }) => status === 'done') ? 'done' : 'partial'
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
