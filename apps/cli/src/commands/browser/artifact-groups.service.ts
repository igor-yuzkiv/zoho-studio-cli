import { stat } from 'node:fs/promises'
import { join, sep } from 'node:path'

import { resolveWorkspaceDataPath } from '@zoho-studio/core'
import type { PullProgress, PullResult } from '@zoho-studio/core'
import { crmArtifactGroups, type CrmArtifactGroup } from '@zoho-studio/zoho-crm'
import { pullBlueprints } from '@zoho-studio/zoho-crm/blueprint'
import { pullClientScripts } from '@zoho-studio/zoho-crm/client-script'
import { pullFields } from '@zoho-studio/zoho-crm/field'
import { pullFunctions } from '@zoho-studio/zoho-crm/function'
import { pullGlobalPicklists } from '@zoho-studio/zoho-crm/global-picklist'
import { pullLayouts } from '@zoho-studio/zoho-crm/layout'
import { pullModules } from '@zoho-studio/zoho-crm/module'
import { pullProfiles } from '@zoho-studio/zoho-crm/profile'
import { pullStaticResources } from '@zoho-studio/zoho-crm/static-resource'
import { pullWebhooks } from '@zoho-studio/zoho-crm/webhook'
import { pullCrmWidgets } from '@zoho-studio/zoho-crm/widget'
import { pullWorkflowActions } from '@zoho-studio/zoho-crm/workflow-action'
import { pullWorkflows } from '@zoho-studio/zoho-crm/workflow-rule'

import type { AreaId, ArtifactGroupSummary, ArtifactIndexEntry, PullOptionName } from './browser.types'

type PullOptions = Partial<Record<PullOptionName, string>>

export type ArtifactGroup = CrmArtifactGroup & {
    area: AreaId
    /** The scope options besides `id`, which every group takes. */
    options: PullOptionName[]
    pull: (options: PullOptions, progress: PullProgress) => Promise<PullResult>
}

const groups = crmArtifactGroups

export const artifactGroups: ArtifactGroup[] = [
    { ...groups.functions, area: 'crm', options: [], pull: (options, progress) => pullFunctions(progress, { id: options.id }) },
    { ...groups.modules, area: 'crm', options: [], pull: (options, progress) => pullModules(progress, { id: options.id }) },
    {
        ...groups.fields,
        area: 'crm',
        options: ['module'],
        pull: (options, progress) => pullFields({ module: options.module, id: options.id }, progress),
    },
    {
        ...groups.layouts,
        area: 'crm',
        options: ['module'],
        pull: (options, progress) => pullLayouts({ module: options.module, id: options.id }, progress),
    },
    {
        ...groups.workflows,
        area: 'crm',
        options: ['module'],
        pull: (options, progress) => pullWorkflows({ module: options.module, id: options.id }, progress),
    },
    {
        ...groups.workflowActions,
        area: 'crm',
        options: ['module', 'type'],
        pull: (options, progress) =>
            pullWorkflowActions(
                { module: options.module, type: options.type, id: options.id } as Parameters<typeof pullWorkflowActions>[0],
                progress
            ),
    },
    {
        ...groups.blueprints,
        area: 'crm',
        options: ['module'],
        pull: (options, progress) => pullBlueprints({ module: options.module, id: options.id }, progress),
    },
    { ...groups.webhooks, area: 'crm', options: [], pull: (options, progress) => pullWebhooks(progress, { id: options.id }) },
    { ...groups.globalPicklists, area: 'crm', options: [], pull: (options, progress) => pullGlobalPicklists(progress, { id: options.id }) },
    { ...groups.profiles, area: 'crm', options: [], pull: (options, progress) => pullProfiles(progress, { id: options.id }) },
    { ...groups.clientScripts, area: 'crm', options: [], pull: (options, progress) => pullClientScripts(progress, { id: options.id }) },
    { ...groups.staticResources, area: 'crm', options: [], pull: (options, progress) => pullStaticResources(progress, { id: options.id }) },
    { ...groups.widgets, area: 'crm', options: [], pull: (options, progress) => pullCrmWidgets(progress, { id: options.id }) },
]

export function findArtifactGroup(area: string, id: string): ArtifactGroup | undefined {
    return artifactGroups.find((group) => group.area === area && group.id === id)
}

export async function summarizeArtifactGroup(projectPath: string, group: ArtifactGroup): Promise<ArtifactGroupSummary> {
    const absolutePath = join(resolveWorkspaceDataPath(projectPath), group.relativePath)
    const { relativePath, area, id, label, command, options, artifactOwnsFolder } = group
    const base = {
        area,
        id,
        label,
        command,
        options,
        relativePath,
        absolutePath,
        artifactOwnsFolder: artifactOwnsFolder ?? false,
    }

    if (!(await stat(absolutePath).catch(() => null))) {
        return { ...base, count: null, pulledAt: null }
    }

    let count = 0
    let newestModifiedAt = 0

    for await (const filePath of new Bun.Glob(group.artifactPattern).scan({ cwd: absolutePath, onlyFiles: true })) {
        count++
        newestModifiedAt = Math.max(newestModifiedAt, (await stat(join(absolutePath, filePath))).mtimeMs)
    }

    return { ...base, count, pulledAt: newestModifiedAt ? new Date(newestModifiedAt).toISOString() : null }
}

/** Every artifact of a group by its file, named after the file: what the page's global search looks through. */
export async function listGroupArtifacts(projectPath: string, group: ArtifactGroup): Promise<ArtifactIndexEntry[]> {
    const absolutePath = join(resolveWorkspaceDataPath(projectPath), group.relativePath)

    if (!(await stat(absolutePath).catch(() => null))) {
        return []
    }

    const entries: ArtifactIndexEntry[] = []

    for await (const filePath of new Bun.Glob(group.artifactPattern).scan({ cwd: absolutePath, onlyFiles: true })) {
        const segments = filePath.split(sep)
        const name = segments.at(-1)!.replace(/(\.metadata)?\.(json|js)$/, '')

        entries.push({ area: group.area, group: group.id, name, path: [group.relativePath, ...segments].join('/') })
    }

    return entries
}
