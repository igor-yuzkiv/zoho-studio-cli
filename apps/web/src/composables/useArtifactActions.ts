import type { ArtifactGroupSummary, PullOptionName } from '@cli/commands/browser/browser.types'
import { Copy, Download, FileText, FolderOpen, Hash, SquareCode } from '@lucide/vue'

import type { ArtifactAction } from '@web/components/ArtifactMenu.vue'
import { useProjectStore } from '@web/stores/project.store'
import { useUiStore } from '@web/stores/ui.store'
import { joinAbsolutePath } from '@web/utils/bundle.utils'

/** Pulled artifacts live under the project's `data/`; the open endpoint takes paths from the project root. */
export function artifactProjectPath(relativePath: string): string {
    return `data/${relativePath}`
}

export type ArtifactActionTarget = {
    name: string
    apiName?: string
    /** The artifact's file or folder, relative to the project's `data/`. */
    relativePath: string
    group?: ArtifactGroupSummary
    /** The artifact's id in Zoho; with a group it adds Pull this artifact, the group's pull with `--id`. */
    zohoId?: string
    /** What the group's pull needs besides `--id`: the module of a field or layout, the type of a workflow action. */
    pullOptions?: Partial<Record<Exclude<PullOptionName, 'id'>, string>>
}

/**
 * The "More actions" menu items of an artifact. Open in VS Code shows only when the server finds the
 * `code` command; Open in Zoho CRM is left out because a pulled artifact does not carry its CRM address.
 */
/** Starts the group's pull with `--id` for one artifact and names the command it runs. */
export function usePullArtifact() {
    const projectStore = useProjectStore()
    const ui = useUiStore()

    return async (group: ArtifactGroupSummary, options: Partial<Record<PullOptionName, string>>) => {
        try {
            const run = await projectStore.startPull(group, options)
            ui.toast(`Pulling: zoho-studio ${run.command}`)
        } catch (error) {
            ui.toast(error instanceof Error ? error.message : String(error))
        }
    }
}

export function useArtifactActions() {
    const projectStore = useProjectStore()
    const ui = useUiStore()
    const pullArtifact = usePullArtifact()

    return (target: ArtifactActionTarget): ArtifactAction[] => {
        const absolutePath = joinAbsolutePath(projectStore.project?.dataPath, target.relativePath)
        const projectPath = artifactProjectPath(target.relativePath)
        const editorActions: ArtifactAction[] = projectStore.project?.editorAvailable
            ? [{ label: 'Open in VS Code', icon: SquareCode, shortcut: 'E', run: () => ui.openInEditor(projectPath) }]
            : []
        const actions: ArtifactAction[] = [
            ...editorActions,
            { label: 'Reveal folder', icon: FolderOpen, run: () => ui.openInEditor(projectPath, 'folder') },
            { label: 'Copy path', separated: true, icon: Copy, run: () => ui.copyText(absolutePath, 'path') },
            {
                label: 'Copy relative path',
                icon: FileText,
                run: () => ui.copyText(target.relativePath, 'relative path'),
            },
            { label: 'Copy name', icon: Copy, run: () => ui.copyText(target.name, 'name') },
        ]

        if (target.apiName && target.apiName !== target.name) {
            actions.push({ label: 'Copy API name', icon: Hash, run: () => ui.copyText(target.apiName!, 'API name') })
        }

        const group = target.group
        const zohoId = target.zohoId
        if (group && zohoId) {
            actions.push({
                label: 'Pull this artifact',
                icon: Download,
                separated: true,
                run: () => pullArtifact(group, { ...target.pullOptions, id: zohoId }),
            })
        }

        return actions
    }
}
