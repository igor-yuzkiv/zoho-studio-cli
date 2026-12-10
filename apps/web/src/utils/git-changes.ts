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

/**
 * The artifact a changed file belongs to: its own matched file, or for a group whose artifact owns
 * its folder (a function's `.deluge` beside its `.metadata.json`), any file in that folder.
 */
export function findChangedArtifact(
    projectRelativePath: string,
    index: ArtifactIndexEntry[],
    groups: ArtifactGroupSummary[]
): ArtifactIndexEntry | undefined {
    if (!projectRelativePath.startsWith(dataPrefix)) return undefined

    const path = projectRelativePath.slice(dataPrefix.length)
    const ownsFolder = new Set(groups.filter((group) => group.artifactOwnsFolder).map((group) => group.id))

    return (
        index.find((entry) => entry.path === path) ??
        index.find((entry) => ownsFolder.has(entry.group) && parentOf(entry.path) === parentOf(path))
    )
}

/** Uncommitted files grouped like the sidebar; files that are no artifact go last, under Other files. */
export function groupGitChanges(
    changes: GitChange[],
    index: ArtifactIndexEntry[],
    groups: ArtifactGroupSummary[]
): GitChangeSection[] {
    const sections = new Map<string | null, GitChangeSection>()

    for (const change of changes) {
        const artifact = findChangedArtifact(change.path, index, groups)
        const groupId = artifact?.group ?? null
        const section = sections.get(groupId) ?? {
            groupId,
            title: groupId ? (groups.find((group) => group.id === groupId)?.label ?? groupId) : 'Other files',
            items: [],
        }

        // A function's code and metadata are one artifact: list it once.
        if (artifact && section.items.some((item) => item.label === artifact.name)) continue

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

/** The git status of an artifact's file relative to `data/`, or null when it is committed. */
export function artifactGitStatus(
    relativePath: string,
    changes: GitChange[],
    index: ArtifactIndexEntry[],
    groups: ArtifactGroupSummary[]
): GitChangeStatus | null {
    const projectPath = `${dataPrefix}${relativePath}`
    const artifact = findChangedArtifact(projectPath, index, groups)
    const change = changes.find((candidate) =>
        artifact
            ? findChangedArtifact(candidate.path, index, groups)?.path === artifact.path
            : candidate.path === projectPath
    )

    return change?.status ?? null
}
