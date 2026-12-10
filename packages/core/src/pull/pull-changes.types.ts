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

export type PullChangeSource = 'browser' | 'cli'

export type PullChangeStatus = 'done' | 'partial' | 'failed'

export type PullChangeItem = {
    /** The artifact file name without its extension, e.g. a function name. */
    name: string
    /** The artifact's matched file, relative to the project's `data/`, with `/` separators. */
    path: string
}

export type PullGroupChanges = {
    group: string
    label: string
    added: PullChangeItem[]
    changed: PullChangeItem[]
    removed: PullChangeItem[]
}

export type PullChangeRecord = {
    id: string
    source: PullChangeSource
    /** The command as it was run, without the binary name. */
    command: string
    groups: string[]
    status: PullChangeStatus
    startedAt: string
    finishedAt: string
    changes: PullGroupChanges[]
}
