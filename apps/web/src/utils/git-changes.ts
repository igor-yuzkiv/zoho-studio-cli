import type {
    ArtifactGroupSummary,
    ArtifactIndexEntry,
    GitChange,
    GitChangeStatus,
} from '@cli/commands/browser/browser.types'
import type { RouteLocationRaw } from 'vue-router'

import { artifactRoute } from './navigation'

export type GitChangeItem = {
    status: GitChangeStatus
    /** The artifact's name, or the file's path when it belongs to no artifact. */
    label: string
    /** Relative to the project root. */
    path: string
    /** Opens the artifact; null for a file outside the pulled groups. */
    to: RouteLocationRaw | null
}

export type GitChangeSection = { groupId: string | null; title: string; items: GitChangeItem[] }

const dataPrefix = 'data/'

function parentOf(path: string) {
    return path.slice(0, path.lastIndexOf('/'))
}

export type ArtifactLookup = (projectRelativePath: string) => ArtifactIndexEntry | undefined

/**
 * Finds the artifact a changed file belongs to: its own matched file, or for a group whose artifact
 * owns its folder (a function's `.deluge` beside its `.metadata.json`), any file in that folder.
 * Built once per index, since a first pull can leave thousands of changed files.
 */
export function createArtifactLookup(index: ArtifactIndexEntry[], groups: ArtifactGroupSummary[]): ArtifactLookup {
    const ownsFolder = new Set(groups.filter((group) => group.artifactOwnsFolder).map((group) => group.id))
    const byPath = new Map(index.map((entry) => [entry.path, entry]))
    const byFolder = new Map(
        index.filter((entry) => ownsFolder.has(entry.group)).map((entry) => [parentOf(entry.path), entry])
    )

    return (projectRelativePath) => {
        if (!projectRelativePath.startsWith(dataPrefix)) return undefined
        const path = projectRelativePath.slice(dataPrefix.length)
        return byPath.get(path) ?? byFolder.get(parentOf(path))
    }
}

/** Uncommitted files grouped like the sidebar; files that are no artifact go last, under Other files. */
export function groupGitChanges(
    changes: GitChange[],
    findArtifact: ArtifactLookup,
    groups: ArtifactGroupSummary[]
): GitChangeSection[] {
    const sections = new Map<string | null, GitChangeSection>()
    const listedArtifacts = new Set<string>()

    for (const change of changes) {
        const artifact = findArtifact(change.path)
        const groupId = artifact?.group ?? null
        const section = sections.get(groupId) ?? {
            groupId,
            title: groupId ? (groups.find((group) => group.id === groupId)?.label ?? groupId) : 'Other files',
            items: [],
        }

        // A function's code and metadata are one artifact: list it once.
        if (artifact && listedArtifacts.has(artifact.path)) continue
        if (artifact) listedArtifacts.add(artifact.path)

        section.items.push({
            status: change.status,
            label: artifact?.name ?? change.path,
            path: change.path,
            to: artifact ? artifactRoute(artifact.group, artifact.path) : null,
        })
        sections.set(groupId, section)
    }

    const order = groups.map((group) => group.id)

    return [...sections.values()].sort((left, right) => {
        if (left.groupId === null) return 1
        if (right.groupId === null) return -1
        return order.indexOf(left.groupId) - order.indexOf(right.groupId)
    })
}

/** The git status of every changed artifact by its file relative to `data/`; computed once per git state. */
export function gitStatusByArtifact(changes: GitChange[], findArtifact: ArtifactLookup): Map<string, GitChangeStatus> {
    const statuses = new Map<string, GitChangeStatus>()

    for (const change of changes) {
        const artifact = findArtifact(change.path)
        const key = artifact?.path ?? change.path.slice(dataPrefix.length)
        if (!statuses.has(key)) statuses.set(key, change.status)
    }

    return statuses
}
