import type { ArtifactGroupSummary, PullOptionName } from '@cli/commands/browser/browser.types'
import { defineStore } from 'pinia'
import { ref } from 'vue'

import { api } from '@web/api/api.client'

export type PullDialogTarget = {
    group: ArtifactGroupSummary
    presetOptions: Partial<Record<PullOptionName, string>>
}

export const useUiStore = defineStore('ui', () => {
    const pullDialogTarget = ref<PullDialogTarget | null>(null)
    const pullPanelOpen = ref(false)
    /** The Pull all CRM checklist, opened from the header's Pull menu. */
    const pullAllOpen = ref(false)
    const loginDialogOpen = ref(false)
    const paletteOpen = ref(false)
    /** The git popover of the header; Home and the palette open it too. */
    const gitOpen = ref(false)
    /** The artifact the open screen shows, named in the breadcrumbs; screens set it as their selection changes. */
    const openArtifactName = ref<string | null>(null)
    /** The open artifact's file relative to `data/`, for Open in VS Code from the keyboard. */
    const openArtifactPath = ref<string | null>(null)
    const toastMessage = ref<string | null>(null)
    let toastTimer: ReturnType<typeof setTimeout> | undefined

    function toast(message: string) {
        toastMessage.value = message
        clearTimeout(toastTimer)
        toastTimer = setTimeout(() => (toastMessage.value = null), 1800)
    }

    /** Opens a path relative to the project in VS Code or the file manager; the server runs the program. */
    async function openInEditor(path: string, target: 'editor' | 'folder' = 'editor') {
        try {
            await api.open({ target, path })
            toast(
                target === 'editor'
                    ? `Opening ${path || 'the project'} in VS Code`
                    : `Showing ${path} in the file manager`
            )
        } catch (error) {
            toast(error instanceof Error ? error.message : String(error))
        }
    }

    async function copyText(text: string, what: string) {
        await navigator.clipboard.writeText(text)
        toast(`Copied ${what}: ${text}`)
    }

    function openPullDialog(group: ArtifactGroupSummary, presetOptions: PullDialogTarget['presetOptions'] = {}) {
        pullDialogTarget.value = { group, presetOptions }
    }

    function closePullDialog() {
        pullDialogTarget.value = null
    }

    return {
        pullDialogTarget,
        pullAllOpen,
        pullPanelOpen,
        loginDialogOpen,
        paletteOpen,
        gitOpen,
        openArtifactName,
        openArtifactPath,
        openInEditor,
        toastMessage,
        toast,
        copyText,
        openPullDialog,
        closePullDialog,
    }
})
