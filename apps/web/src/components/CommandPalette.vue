<script setup lang="ts">
import type { ApiOperationEntry } from '@cli/commands/browser/browser.types'
import { Download, GitBranch, LogIn, Moon, Search, SquareArrowOutUpRight, SquareCode } from '@lucide/vue'
import { computed, nextTick, ref, watch, type Component } from 'vue'
import { useRouter, type RouteLocationRaw } from 'vue-router'

import { api } from '@web/api/api.client'
import { useProjectStore } from '@web/stores/project.store'
import { useThemeStore } from '@web/stores/theme.store'
import { useUiStore } from '@web/stores/ui.store'
import { groupIcon } from '@web/utils/group-icons'
import { artifactRoute, crmNavigation, findNavItem, groupRoute, studioScreens } from '@web/utils/navigation'

type PaletteOption = {
    key: string
    section: 'Artifacts' | 'Commands' | 'API operations'
    label: string
    hint?: string
    icon: Component
    mono?: boolean
    run: () => void
}

/** Enough to see that more exist without turning the palette into a list screen. */
const artifactLimit = 30
const operationLimit = 8
const searchDelayMs = 200

const router = useRouter()
const projectStore = useProjectStore()
const theme = useThemeStore()
const ui = useUiStore()

const query = ref('')
const activeIndex = ref(0)
const operations = ref<ApiOperationEntry[]>([])
const input = ref<HTMLInputElement | null>(null)
let searchTimer: ReturnType<typeof setTimeout> | undefined
/** Focus goes back where it was when the palette closes. */
let focusBeforeOpen: HTMLElement | null = null

function close() {
    ui.paletteOpen = false
}

function go(to: RouteLocationRaw) {
    close()
    void router.push(to)
}

function matches(needle: string, ...values: (string | undefined)[]) {
    return values.some((value) => value?.toLowerCase().includes(needle))
}

const groupLabels = computed(() => {
    const labels = new Map<string, string>()

    for (const item of crmNavigation.flatMap(({ items }) => items)) {
        for (const child of item.children ?? []) labels.set(child.groupId, `${item.label} · ${child.label}`)
        if (!item.children) labels.set(item.id, item.label)
    }

    return labels
})

const commands = computed<PaletteOption[]>(() => {
    const screens: PaletteOption[] = [
        {
            key: 'go:home',
            section: 'Commands',
            label: 'Go to Home',
            icon: SquareArrowOutUpRight,
            run: () => go({ name: 'home' }),
        },
        ...crmNavigation
            .flatMap(({ items }) => items)
            .flatMap((item) =>
                (item.children ?? [{ label: item.label, groupId: item.id }]).map((child) => ({
                    key: `go:${child.groupId}`,
                    section: 'Commands' as const,
                    label: `Go to ${groupLabels.value.get(child.groupId) ?? child.label}`,
                    icon: groupIcon(child.groupId),
                    run: () => go(groupRoute('crm', child.groupId)),
                }))
            ),
        ...(['widgets-lab', 'docs', 'pulls', 'logs'] as const).map((name) => ({
            key: `go:${name}`,
            section: 'Commands' as const,
            label: `Go to ${studioScreens[name].label}`,
            icon: studioScreens[name].icon,
            run: () => go({ name }),
        })),
    ]

    const pulls: PaletteOption[] = projectStore.groups.map((group) => ({
        key: `pull:${group.id}`,
        section: 'Commands',
        label: `Pull ${group.label.toLowerCase()}…`,
        hint: group.command,
        icon: Download,
        run: () => {
            close()
            ui.openPullDialog(group)
        },
    }))

    return [
        ...pulls,
        {
            key: 'login',
            section: 'Commands',
            label: 'Log in to Zoho…',
            icon: LogIn,
            run: () => {
                close()
                ui.loginDialogOpen = true
            },
        },
        ...(projectStore.project?.editorAvailable
            ? [
                  {
                      key: 'editor',
                      section: 'Commands' as const,
                      label: 'Open project in VS Code',
                      icon: SquareCode,
                      run: () => {
                          close()
                          void ui.openInEditor('')
                      },
                  },
              ]
            : []),
        ...(projectStore.git.available
            ? [
                  {
                      key: 'git',
                      section: 'Commands' as const,
                      label: 'Git status',
                      hint: `${projectStore.git.branch ?? 'detached'} · ${projectStore.git.changes.length} uncommitted`,
                      icon: GitBranch,
                      run: () => {
                          close()
                          ui.gitOpen = true
                      },
                  },
              ]
            : []),
        {
            key: 'theme',
            section: 'Commands',
            label: `Switch to ${theme.theme === 'dark' ? 'light' : 'dark'} theme`,
            icon: Moon,
            run: () => {
                theme.toggle()
                close()
            },
        },
        ...screens,
    ]
})

const options = computed<PaletteOption[]>(() => {
    const needle = query.value.trim().toLowerCase()
    const artifacts = needle
        ? (projectStore.artifactIndex ?? [])
              .filter((entry) => matches(needle, entry.name))
              .slice(0, artifactLimit)
              .map<PaletteOption>((entry) => ({
                  key: `artifact:${entry.path}`,
                  section: 'Artifacts',
                  label: entry.name,
                  hint: [
                      groupLabels.value.get(entry.group) ?? findNavItem(entry.group)?.label ?? entry.group,
                      entry.path.split('/')[2],
                  ]
                      .filter((part) => part && part !== entry.name && !part.startsWith(`${entry.name}.`))
                      .join(' · '),
                  icon: groupIcon(entry.group),
                  run: () => go(artifactRoute(entry.group, entry.path)),
              }))
        : []
    const operationOptions = operations.value.slice(0, operationLimit).map<PaletteOption>((operation) => ({
        key: `operation:${operation.service}:${operation.method}:${operation.path}:${operation.operationId}`,
        section: 'API operations',
        label: `${operation.method} ${operation.path}`,
        hint: operation.service,
        icon: Search,
        mono: true,
        run: () => go({ name: 'docs', params: { service: operation.service }, query: { q: operation.operationId } }),
    }))
    const commandOptions = commands.value.filter((command) => !needle || matches(needle, command.label, command.hint))

    return [...artifacts, ...commandOptions, ...operationOptions]
})

watch(options, () => (activeIndex.value = 0))

watch(query, (value) => {
    clearTimeout(searchTimer)
    const needle = value.trim()

    if (needle.length < 2 || !projectStore.docsServices.some((service) => service.built)) {
        operations.value = []
        return
    }

    searchTimer = setTimeout(async () => {
        operations.value = await api.searchApiOperations(needle).catch(() => [])
    }, searchDelayMs)
})

watch(
    () => ui.paletteOpen,
    async (open) => {
        if (!open) {
            focusBeforeOpen?.focus()
            return
        }

        focusBeforeOpen = document.activeElement instanceof HTMLElement ? document.activeElement : null
        query.value = ''
        operations.value = []
        if (!projectStore.artifactIndex) void projectStore.loadArtifactIndex()
        await nextTick()
        input.value?.focus()
    }
)

function move(step: number) {
    const count = options.value.length
    if (count === 0) return
    activeIndex.value = (activeIndex.value + step + count) % count
    void nextTick(() => document.querySelector('[data-palette-active="true"]')?.scrollIntoView({ block: 'nearest' }))
}

function runActive() {
    options.value[activeIndex.value]?.run()
}

function startsSection(index: number) {
    return index === 0 || options.value[index - 1]?.section !== options.value[index]?.section
}
</script>

<template>
    <Transition name="fade">
        <div
            v-if="ui.paletteOpen"
            class="fixed inset-0 z-50 flex items-start justify-center bg-overlay pt-[12vh]"
            @click.self="close"
        >
            <div
                class="w-[620px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-line bg-surface shadow-2xl"
                role="dialog"
                aria-modal="true"
                aria-label="Search"
                @keydown.esc.prevent="close"
                @keydown.down.prevent="move(1)"
                @keydown.up.prevent="move(-1)"
                @keydown.enter.prevent="runActive"
                @keydown.tab.prevent
            >
                <div class="flex items-center gap-2 border-b border-line px-3.5 py-3">
                    <Search :size="16" class="text-faint" />
                    <input
                        ref="input"
                        v-model="query"
                        class="min-w-0 flex-1 bg-transparent text-[15px] outline-none"
                        placeholder="Search artifacts, API operations, commands"
                        aria-label="Search artifacts, API operations, commands"
                        role="combobox"
                        :aria-expanded="options.length > 0"
                        :aria-activedescendant="options.length ? `palette-option-${activeIndex}` : undefined"
                        aria-controls="palette-options"
                    />
                    <kbd class="rounded border border-line px-1 font-mono text-[10.5px] text-faint">Esc</kbd>
                </div>
                <ul id="palette-options" class="max-h-[60vh] overflow-y-auto py-1" role="listbox">
                    <template v-for="(option, index) in options" :key="option.key">
                        <li
                            v-if="startsSection(index)"
                            class="px-3.5 pt-2 pb-0.5 text-[10.5px] tracking-wider text-faint uppercase"
                            role="presentation"
                        >
                            {{ option.section }}
                        </li>
                        <li
                            :id="`palette-option-${index}`"
                            role="option"
                            :aria-selected="index === activeIndex"
                            :data-palette-active="index === activeIndex"
                            class="flex cursor-pointer items-center gap-2.5 px-3.5 py-1.5"
                            :class="index === activeIndex && 'bg-accent-soft'"
                            @mousemove="activeIndex = index"
                            @click="option.run()"
                        >
                            <component :is="option.icon" :size="15" class="shrink-0 text-faint" />
                            <span class="truncate" :class="option.mono && 'font-mono text-[13px]'">{{
                                option.label
                            }}</span>
                            <span v-if="option.hint" class="truncate text-xs text-faint">{{ option.hint }}</span>
                        </li>
                    </template>
                    <li v-if="options.length === 0" class="px-3.5 py-3 text-muted">Nothing matches “{{ query }}”.</li>
                </ul>
            </div>
        </div>
    </Transition>
</template>
