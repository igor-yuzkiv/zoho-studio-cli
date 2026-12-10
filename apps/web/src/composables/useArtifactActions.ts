import type { ArtifactGroupSummary } from '@cli/commands/browser/browser.types'
import { Copy, Download, FileText, Hash } from '@lucide/vue'

import type { ArtifactAction } from '@web/components/ArtifactMenu.vue'
import { useProjectStore } from '@web/stores/project.store'
import { useUiStore } from '@web/stores/ui.store'
import { joinAbsolutePath } from '@web/utils/bundle.utils'

export type ArtifactActionTarget = {
    name: string
    apiName?: string
    /** The artifact's file or folder, relative to the project's `data/`. */
    relativePath: string
    group?: ArtifactGroupSummary
    /** The module the artifact belongs to, when its group can be pulled per module. */
    module?: string
}

/**
 * The "More actions" menu items of an artifact. Open in VS Code and Reveal folder join them once the server can
 * open them; Open in Zoho CRM is left out because a pulled artifact does not carry its CRM address.
 */
export function useArtifactActions() {
    const projectStore = useProjectStore()
    const ui = useUiStore()

    return (target: ArtifactActionTarget): ArtifactAction[] => {
        const absolutePath = joinAbsolutePath(projectStore.project?.dataPath, target.relativePath)
        const actions: ArtifactAction[] = [
            { label: 'Copy path', icon: Copy, run: () => ui.copyText(absolutePath, 'path') },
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
        if (group && target.module && group.options.includes('module')) {
            actions.push({
                label: `Pull ${group.label.toLowerCase()} of ${target.module}`,
                icon: Download,
                separated: true,
                run: () => ui.openPullDialog(group, { module: target.module }),
            })
        }

        return actions
    }
}
