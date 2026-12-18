<script setup lang="ts">
import { ChevronDown, Download, Moon, Search, SquareCode, Sun } from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

import { useProjectStore } from '@web/stores/project.store'
import { useThemeStore } from '@web/stores/theme.store'
import { useUiStore } from '@web/stores/ui.store'
import { groupIcon } from '@web/utils/group-icons'
import { describeScreen, pullGroupIdsOf } from '@web/utils/navigation'
import { formatTimeAgo } from '@web/utils/time.utils'

import AppButton from './AppButton.vue'
import GitButton from './GitButton.vue'

const route = useRoute()
const projectStore = useProjectStore()
const theme = useThemeStore()
const ui = useUiStore()

const pullMenuOpen = ref(false)
const shortcutLabel = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K'

const artifactName = computed(() => (route.name === 'group' ? ui.openArtifactName : null))

const screen = computed(() =>
    describeScreen(route, artifactName.value, (name) => {
        const title = projectStore.docsServices.find((service) => service.name === name)?.title ?? name
        return title.replace(/^Zoho /, '')
    })
)

const environment = computed(() => {
    const type = projectStore.project?.organization?.type

    return type === 'production' || type === 'sandbox' ? type : null
})

const currentGroup = computed(() =>
    screen.value.groupId ? projectStore.findGroup('crm', screen.value.groupId) : undefined
)

const pullGroups = computed(() =>
    screen.value.groupId
        ? pullGroupIdsOf(screen.value.groupId)
              .map((id) => projectStore.findGroup('crm', id))
              .filter((group) => group !== undefined)
        : []
)

const run = computed(() => projectStore.currentRun ?? projectStore.latestRun)
const runTone = computed(() => {
    switch (run.value?.status) {
        case 'done':
            return 'bg-ok'
        case 'partial':
            return 'bg-warn'
        case 'failed':
            return 'bg-err'
        default:
            return 'bg-accent'
    }
})

const authorized = computed(() => projectStore.project?.auth === 'authorized')

function openPullAll() {
    pullMenuOpen.value = false
    ui.pullAllOpen = true
}

watch(
    () => route.fullPath,
    () => (pullMenuOpen.value = false)
)
</script>

<template>
    <header class="flex h-12 shrink-0 items-center gap-2.5 border-b border-line bg-surface px-3.5" data-testid="topbar">
        <span
            v-if="environment"
            class="shrink-0 rounded-full px-2 text-[11px] leading-[18px] font-semibold"
            :class="environment === 'production' ? 'bg-err-soft text-err' : 'bg-warn-soft text-warn'"
            data-testid="environment"
        >
            {{ environment }}
        </span>
        <nav
            class="flex max-w-[45%] min-w-32 shrink-0 items-center gap-1.5 overflow-hidden whitespace-nowrap text-faint"
            aria-label="Breadcrumbs"
        >
            <template v-for="(crumb, index) in screen.crumbs" :key="index">
                <span v-if="index > 0" aria-hidden="true">/</span>
                <b v-if="index === screen.crumbs.length - 1" class="truncate font-semibold text-fg" aria-current="page">
                    {{ crumb.label }}
                </b>
                <RouterLink v-else-if="crumb.to" :to="crumb.to" class="hover:text-fg">{{ crumb.label }}</RouterLink>
                <span v-else>{{ crumb.label }}</span>
            </template>
        </nav>

        <button
            type="button"
            class="mx-auto flex h-[30px] max-w-[460px] min-w-0 flex-1 basis-40 items-center gap-2 rounded-[7px] border border-line bg-bg px-2.5 text-faint hover:border-faint"
            aria-label="Search artifacts, API operations, and commands"
            aria-keyshortcuts="Control+K Meta+K"
            @click="ui.paletteOpen = true"
        >
            <Search :size="14" />
            <span class="truncate">Search artifacts, API operations, commands</span>
            <kbd class="ml-auto rounded border border-line bg-surface px-1 font-mono text-[10.5px]">{{
                shortcutLabel
            }}</kbd>
        </button>

        <div class="flex shrink-0 items-center gap-1.5">
            <GitButton />
            <span
                v-if="currentGroup"
                class="inline-flex items-center gap-1.5 rounded-full border border-line px-2 text-[11.5px] leading-5 text-muted"
                :title="currentGroup.pulledAt ?? undefined"
            >
                <span class="size-1.5 rounded-full" :class="currentGroup.pulledAt ? 'bg-ok' : 'bg-warn'" />
                {{ currentGroup.pulledAt ? `pulled ${formatTimeAgo(currentGroup.pulledAt)}` : 'not pulled' }}
            </span>

            <div class="relative">
                <AppButton
                    size="sm"
                    :aria-expanded="pullMenuOpen"
                    aria-haspopup="menu"
                    @click="pullMenuOpen = !pullMenuOpen"
                >
                    <Download :size="13" /> Pull
                    <ChevronDown :size="13" class="text-faint" />
                </AppButton>
                <div
                    v-if="pullMenuOpen"
                    class="absolute top-full right-0 z-40 mt-1 w-[270px] overflow-hidden rounded-lg border border-line bg-surface p-1 shadow-xl"
                    role="menu"
                >
                    <button
                        type="button"
                        role="menuitem"
                        class="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[13px] hover:bg-hover"
                        @click="openPullAll"
                    >
                        <Download :size="14" class="text-faint" />
                        <b class="font-semibold">Pull all CRM…</b>
                        <span class="ml-auto text-[11px] text-faint">choose groups</span>
                    </button>
                    <template v-if="pullGroups.length">
                        <hr class="my-1 border-line" />
                        <div class="px-2 pt-1 pb-0.5 text-[11px] tracking-wider text-faint uppercase">This screen</div>
                        <button
                            v-for="group in pullGroups"
                            :key="group.id"
                            type="button"
                            role="menuitem"
                            class="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[13px] hover:bg-hover"
                            @click="((pullMenuOpen = false), ui.openPullDialog(group))"
                        >
                            <component :is="groupIcon(group.id)" :size="14" class="text-faint" />
                            {{ group.label }}
                            <span class="ml-auto font-mono text-[11px] text-faint">{{
                                formatTimeAgo(group.pulledAt)
                            }}</span>
                        </button>
                    </template>
                </div>
            </div>

            <button
                v-if="projectStore.project?.editorAvailable"
                type="button"
                class="grid size-7 place-items-center rounded-md border border-line text-muted hover:bg-hover hover:text-fg"
                aria-label="Open project in VS Code"
                title="Open project in VS Code"
                @click="ui.openInEditor('')"
            >
                <SquareCode :size="15" />
            </button>

            <button
                v-if="run"
                type="button"
                class="inline-flex h-7 max-w-56 items-center gap-1.5 rounded-md px-2 text-xs text-muted hover:bg-hover"
                :aria-label="`Last pull: ${run.command}, ${run.status}`"
                :aria-expanded="ui.pullPanelOpen"
                @click="ui.pullPanelOpen = !ui.pullPanelOpen"
            >
                <span
                    v-if="run.status === 'running'"
                    class="size-3 shrink-0 animate-spin rounded-full border-2 border-line border-t-accent"
                />
                <span v-else class="size-1.5 shrink-0 rounded-full" :class="runTone" />
                <span class="truncate">
                    {{ run.status === 'running' ? `${run.completed}/${run.total}` : run.status }}
                </span>
            </button>

            <button
                type="button"
                class="inline-flex h-7 items-center gap-1.5 rounded-full border border-line px-2 text-[11.5px] text-muted hover:bg-hover"
                :aria-label="authorized ? 'Authorized — log in again' : 'Not logged in — log in'"
                @click="ui.loginDialogOpen = true"
            >
                <span class="size-1.5 rounded-full" :class="authorized ? 'bg-ok' : 'bg-err'" />
                {{ authorized ? 'Authorized' : 'Log in' }}
            </button>

            <button
                type="button"
                class="grid size-7 place-items-center rounded-md text-muted hover:bg-hover"
                :aria-label="`Switch to ${theme.theme === 'dark' ? 'light' : 'dark'} theme`"
                @click="theme.toggle()"
            >
                <component :is="theme.theme === 'dark' ? Moon : Sun" :size="15" />
            </button>
        </div>
    </header>
</template>
