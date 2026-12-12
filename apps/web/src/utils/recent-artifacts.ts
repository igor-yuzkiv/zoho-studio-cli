import { findNavItem } from './navigation'

export type RecentArtifact = {
    name: string
    groupId: string
    /** The address that reopens it, e.g. `/crm/functions?path=…`. */
    route: string
    /** The artifact's file relative to `data/`, when the screen names one. */
    path: string | null
    openedAt: string
}

const storageKey = 'zoho-studio:recent-artifacts'
/** A launcher list, not a history: the last few are what you come back to. */
const keptCount = 6

export function readRecentArtifacts(): RecentArtifact[] {
    try {
        const stored = JSON.parse(localStorage.getItem(storageKey) ?? '[]') as unknown
        return Array.isArray(stored)
            ? (stored as Partial<RecentArtifact>[]).filter(
                  (entry): entry is RecentArtifact =>
                      typeof entry?.name === 'string' &&
                      typeof entry.route === 'string' &&
                      typeof entry.groupId === 'string'
              )
            : []
    } catch {
        return []
    }
}

export function rememberRecentArtifact(artifact: Omit<RecentArtifact, 'openedAt'>): void {
    const others = readRecentArtifacts().filter(
        (entry) => !(entry.groupId === artifact.groupId && entry.name === artifact.name)
    )
    const next = [{ ...artifact, openedAt: new Date().toISOString() }, ...others].slice(0, keptCount)

    localStorage.setItem(storageKey, JSON.stringify(next))
}

const kindLabels: Record<string, string> = {
    modules: 'Module',
    'global-picklists': 'Global picklist',
    functions: 'Function',
    workflows: 'Workflow rule',
    'workflow-actions': 'Workflow action',
    blueprints: 'Blueprint',
    webhooks: 'Webhook',
    'client-scripts': 'Client script',
    'static-resources': 'Static resource',
    profiles: 'Profile',
    widgets: 'Widget',
}

/** What kind of artifact a group holds, for a tag beside its name. */
export function artifactKindLabel(groupId: string): string {
    return kindLabels[groupId] ?? findNavItem(groupId)?.label ?? groupId
}
