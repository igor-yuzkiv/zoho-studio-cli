import type { RunSource } from '../logger'

/**
 * A group of pulled artifacts whose changes a pull records: the files under `relativePath` that
 * match `artifactPattern`, one file per artifact.
 */
export type TrackedArtifactGroup = {
    id: string
    label: string
    /** Relative to the project's `data/`. */
    relativePath: string
    /** Matches one file per artifact, relative to `relativePath`. */
    artifactPattern: string
    /**
     * Each artifact owns the folder its matched file sits in, so every file directly in that folder
     * belongs to it — a function's `.deluge` next to its `.metadata.json`.
     */
    artifactOwnsFolder?: boolean
}

export type PullGroupStatus = 'done' | 'partial' | 'failed'

/** `unfinished` until the run ends, and for good when it was interrupted. */
export type PullChangeStatus = PullGroupStatus | 'unfinished'

export type PullGroupError = {
    /** The item that failed; null when the pull of the whole group did. */
    name: string | null
    message: string
}

export type PullChangeItem = {
    /** The artifact file name without its extension, e.g. a function name. */
    name: string
    /** The artifact's matched file, relative to the project's `data/`, with `/` separators. */
    path: string
}

export type PullGroupChanges = {
    group: string
    label: string
    /** Absent, like `errors`, in a record written before a run kept them per group. */
    status?: PullGroupStatus
    errors?: PullGroupError[]
    added: PullChangeItem[]
    changed: PullChangeItem[]
    removed: PullChangeItem[]
}

/** What one run pulled: a single command, a whole preset, or every group checked on the page. */
export type PullChangeRecord = {
    /** The id of the run, also on its log lines as `runId`. */
    id: string
    source: RunSource
    /** The command as it was run, without the binary name. */
    command: string
    groups: string[]
    status: PullChangeStatus
    startedAt: string
    /** When the last recorded group finished. */
    finishedAt: string
    /** One entry per pull of the run, in the order they ran; a group pulled twice has two. */
    changes: PullGroupChanges[]
}
