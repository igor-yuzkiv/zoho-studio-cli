import type { ArtifactGroupSummary, PullOptionName } from '@cli/commands/browser/browser.types'
import { defineStore } from 'pinia'
import { ref } from 'vue'

export type PullDialogTarget = {
    group: ArtifactGroupSummary
    presetOptions: Partial<Record<PullOptionName, string>>
}

export const useUiStore = defineStore('ui', () => {
    const pullDialogTarget = ref<PullDialogTarget | null>(null)
    const pullPanelOpen = ref(false)
    const loginDialogOpen = ref(false)
    const paletteOpen = ref(false)
    /** The artifact the open screen shows, named in the breadcrumbs; screens set it as their selection changes. */
    const openArtifactName = ref<string | null>(null)
    const toastMessage = ref<string | null>(null)
    let toastTimer: ReturnType<typeof setTimeout> | undefined

    function toast(message: string) {
        toastMessage.value = message
        clearTimeout(toastTimer)
        toastTimer = setTimeout(() => (toastMessage.value = null), 1800)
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
        pullPanelOpen,
        loginDialogOpen,
        paletteOpen,
        openArtifactName,
        toastMessage,
        toast,
        copyText,
        openPullDialog,
        closePullDialog,
    }
})
