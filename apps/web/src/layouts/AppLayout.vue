<script setup lang="ts">
import { onMounted, onUnmounted, watch, watchEffect } from 'vue'
import { RouterView, useRoute } from 'vue-router'

import AppSidebar from '@web/components/AppSidebar.vue'
import AppToast from '@web/components/AppToast.vue'
import AppTopbar from '@web/components/AppTopbar.vue'
import CommandPalette from '@web/components/CommandPalette.vue'
import LoginDialog from '@web/components/LoginDialog.vue'
import PullDialog from '@web/components/PullDialog.vue'
import PullAllDialog from '@web/components/PullAllDialog.vue'
import PullPanel from '@web/components/PullPanel.vue'
import { useProjectStore } from '@web/stores/project.store'
import { useUiStore } from '@web/stores/ui.store'
import { rememberRecentArtifact } from '@web/utils/recent-artifacts'

const projectStore = useProjectStore()
const ui = useUiStore()
const route = useRoute()

// Only an artifact you picked counts as opened, not the first item a screen shows by default.
// Keyed on the name alone: the address changes first, and the name of the new artifact follows it.
watch(
    () => ui.openArtifactName,
    (name) => {
        const picked = route.query.path !== undefined || route.query.module !== undefined
        if (name && route.name === 'group' && picked) {
            rememberRecentArtifact({
                name,
                groupId: String(route.params.group),
                route: route.fullPath,
                path: ui.openArtifactPath,
            })
        }
    }
)
let stopListening = () => {}

function onKeydown(event: KeyboardEvent) {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        ui.paletteOpen = !ui.paletteOpen
        return
    }

    const typing = (event.target as HTMLElement | null)?.closest('input, textarea, select, [contenteditable="true"]')
    const plainKey = !event.ctrlKey && !event.metaKey && !event.altKey
    // A key must not act on the page behind a dialog.
    const modalOpen = ui.paletteOpen || document.querySelector('[aria-modal="true"]') !== null

    if (
        event.key.toLowerCase() === 'g' &&
        plainKey &&
        !event.repeat &&
        !typing &&
        !ui.paletteOpen &&
        projectStore.git.available
    ) {
        ui.gitOpen = !ui.gitOpen
        return
    }

    // E opens the open artifact in VS Code, the shortcut its button and menu item show.
    if (event.key.toLowerCase() === 'e' && plainKey && !event.repeat && !typing && !modalOpen && ui.openArtifactPath) {
        if (projectStore.project?.editorAvailable) void ui.openInEditor(`data/${ui.openArtifactPath}`)
    }
}

// Several projects can be open in tabs side by side, so the tab names the project.
watchEffect(() => {
    document.title = projectStore.project ? `${projectStore.project.name} · Zoho Studio` : 'Zoho Studio'
})

onMounted(() => {
    void projectStore.load()
    stopListening = projectStore.listen()
    // Read up front so the first search answers at once.
    void projectStore.loadArtifactIndex().catch(() => {})
    window.addEventListener('keydown', onKeydown)
})

onUnmounted(() => {
    stopListening()
    window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
    <div class="flex h-full flex-col">
        <div class="grid min-h-0 flex-1 grid-cols-[auto_minmax(0,1fr)]">
            <AppSidebar />
            <main class="flex min-h-0 min-w-0 flex-col">
                <AppTopbar />
                <p
                    v-if="projectStore.loadError"
                    class="border-b border-err/40 bg-err/10 px-5 py-2 text-[13px] text-err"
                >
                    Cannot reach the Zoho Studio server: {{ projectStore.loadError }}
                </p>
                <div class="min-h-0 flex-1 overflow-auto">
                    <RouterView />
                </div>
            </main>
        </div>
    </div>
    <PullDialog />
    <PullAllDialog />
    <PullPanel />
    <LoginDialog />
    <CommandPalette />
    <AppToast />
</template>
