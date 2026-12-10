import { onUnmounted, watch, type WatchSource } from 'vue'

import { useUiStore } from '@web/stores/ui.store'

/** Names the artifact a screen shows in the breadcrumbs, also when it was opened as the default first item. */
export function useOpenArtifactName(
    name: WatchSource<string | null | undefined>,
    relativePath?: WatchSource<string | null | undefined>
) {
    const ui = useUiStore()

    watch(name, (value) => (ui.openArtifactName = value ?? null), { immediate: true })
    if (relativePath) watch(relativePath, (value) => (ui.openArtifactPath = value ?? null), { immediate: true })
    onUnmounted(() => {
        ui.openArtifactName = null
        ui.openArtifactPath = null
    })
}
