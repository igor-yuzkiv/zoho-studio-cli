<script setup lang="ts">
import type { GitCommit } from '@cli/commands/browser/browser.types'
import { ArrowDown, ArrowUp, Check, Copy, GitBranch } from '@lucide/vue'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter, type RouteLocationRaw } from 'vue-router'

import { api } from '@web/api/api.client'
import { useProjectStore } from '@web/stores/project.store'
import { useUiStore } from '@web/stores/ui.store'
import { groupGitChanges } from '@web/utils/git-changes'
import { formatTimeAgo } from '@web/utils/time.utils'

type GitTab = 'changes' | 'history'

const commitPageSize = 30

const projectStore = useProjectStore()
const ui = useUiStore()
const router = useRouter()

const root = ref<HTMLElement | null>(null)
const tab = ref<GitTab>('changes')
const commits = ref<GitCommit[]>([])
const commitsLoading = ref(false)
const allCommitsLoaded = ref(false)

const state = computed(() => (projectStore.git.available ? projectStore.git : null))
const sections = computed(() =>
    state.value ? groupGitChanges(state.value.changes, projectStore.artifactIndex ?? [], projectStore.groups) : []
)
const summary = computed(() => {
    const git = state.value
    if (!git) return ''
    const changes = git.changes.length ? `${git.changes.length} uncommitted files` : 'nothing to commit'
    return `${git.branch ?? 'detached HEAD'} · ${git.ahead} to push · ${git.behind} to pull · ${changes}`
})

const statusTone = { M: 'text-warn', A: 'text-ok', R: 'text-ok', D: 'text-err', U: 'text-faint' }

async function loadCommits(reset = false) {
    if (commitsLoading.value) return
    commitsLoading.value = true
    try {
        const page = await api.getGitLog(reset ? 0 : commits.value.length, commitPageSize)
        commits.value = reset ? page : [...commits.value, ...page]
        allCommitsLoaded.value = page.length < commitPageSize
    } finally {
        commitsLoading.value = false
    }
}

function open(to: RouteLocationRaw | null, path: string) {
    ui.gitOpen = false
    if (to) void router.push(to)
    else if (projectStore.project?.editorAvailable) void ui.openInEditor(path)
}

function copyStatus() {
    void ui.copyText(
        [summary.value, ...(state.value?.changes ?? []).map((change) => `${change.status} ${change.path}`)].join('\n'),
        'git status'
    )
}

watch(
    () => ui.gitOpen,
    (isOpen) => {
        if (!isOpen) return
        void projectStore.loadGit()
        if (!projectStore.artifactIndex) void projectStore.loadArtifactIndex()
        if (tab.value === 'history') void loadCommits(true)
    }
)
watch(tab, (value) => {
    if (value === 'history') void loadCommits(true)
})

function closeOutside(event: PointerEvent) {
    if (ui.gitOpen && !root.value?.contains(event.target as Node)) ui.gitOpen = false
}

function closeOnEscape(event: KeyboardEvent) {
    if (ui.gitOpen && event.key === 'Escape') ui.gitOpen = false
}

/** Commits happen in the terminal, so coming back to the tab is the moment the state may have changed. */
function refreshOnFocus() {
    if (document.visibilityState === 'visible') void projectStore.loadGit()
}

onMounted(() => {
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    document.addEventListener('visibilitychange', refreshOnFocus)
})
onUnmounted(() => {
    document.removeEventListener('pointerdown', closeOutside)
    document.removeEventListener('keydown', closeOnEscape)
    document.removeEventListener('visibilitychange', refreshOnFocus)
})
</script>

<template>
    <div v-if="state" ref="root" class="relative" data-testid="git">
        <button
            type="button"
            class="inline-flex h-7 items-center rounded-md border border-line px-0.5 text-xs text-muted hover:bg-hover hover:text-fg"
            :aria-label="`Git: ${summary}`"
            :title="summary"
            :aria-expanded="ui.gitOpen"
            aria-haspopup="dialog"
            aria-keyshortcuts="G"
            @click="ui.gitOpen = !ui.gitOpen"
        >
            <span class="px-1.5"><GitBranch :size="14" /></span>
            <span class="inline-flex items-center gap-0.5 border-l border-line px-1.5 font-mono" data-testid="git-sync">
                <ArrowUp :size="11" />{{ state.ahead }} <ArrowDown :size="11" />{{ state.behind }}
            </span>
            <span class="inline-flex items-center gap-1 border-l border-line px-1.5 font-mono" data-testid="git-count">
                <template v-if="state.changes.length">
                    <span class="size-1.5 rounded-full bg-warn" /><span class="text-warn">{{
                        state.changes.length
                    }}</span>
                </template>
                <Check v-else :size="13" class="text-ok" />
            </span>
        </button>

        <div
            v-if="ui.gitOpen"
            class="absolute top-full right-0 z-40 mt-1 w-[360px] overflow-hidden rounded-lg border border-line bg-surface shadow-xl"
            role="dialog"
            aria-label="Git"
        >
            <div class="px-3 pt-2.5 pb-2">
                <div class="flex items-center gap-1.5 font-semibold">
                    <GitBranch :size="14" class="text-faint" /> {{ state.branch ?? 'detached HEAD' }}
                </div>
                <div class="text-xs text-faint">
                    {{ state.ahead }} to push · {{ state.behind }} to pull ·
                    {{ state.upstream ?? 'no upstream' }}
                </div>
            </div>
            <div class="flex items-center gap-1 border-b border-line px-2" role="tablist">
                <button
                    v-for="option in [
                        { id: 'changes', label: `Changes · ${state.changes.length}` },
                        { id: 'history', label: 'History' },
                    ] as const"
                    :key="option.id"
                    type="button"
                    role="tab"
                    :aria-selected="tab === option.id"
                    class="-mb-px border-b-2 px-2 py-1.5 text-[13px]"
                    :class="tab === option.id ? 'border-accent font-semibold text-fg' : 'border-transparent text-muted'"
                    @click="tab = option.id"
                >
                    {{ option.label }}
                </button>
                <button
                    type="button"
                    class="ml-auto grid size-6 place-items-center rounded text-faint hover:bg-hover hover:text-fg"
                    aria-label="Copy git status"
                    title="Copy git status"
                    @click="copyStatus"
                >
                    <Copy :size="13" />
                </button>
            </div>

            <div class="max-h-[340px] overflow-y-auto py-1">
                <template v-if="tab === 'changes'">
                    <p v-if="!state.changes.length" class="px-3 py-2 text-muted">Nothing to commit.</p>
                    <template v-for="section in sections" :key="section.title">
                        <div class="px-3 pt-2 pb-0.5 text-[10.5px] tracking-wider text-faint uppercase">
                            {{ section.title }} · {{ section.items.length }}
                        </div>
                        <button
                            v-for="item in section.items"
                            :key="item.path"
                            type="button"
                            class="flex w-full items-center gap-2 px-3 py-1 text-left text-[13px] hover:bg-hover"
                            :title="item.path"
                            @click="open(item.to, item.path)"
                        >
                            <span
                                class="w-3 shrink-0 font-mono text-[11px] font-semibold"
                                :class="statusTone[item.status]"
                                >{{ item.status }}</span
                            >
                            <span class="truncate" :class="!item.to && 'font-mono text-xs'">{{ item.label }}</span>
                        </button>
                    </template>
                </template>
                <template v-else>
                    <p v-if="!commits.length && !commitsLoading" class="px-3 py-2 text-muted">No commits yet.</p>
                    <div
                        v-for="commit in commits"
                        :key="commit.hash"
                        class="flex items-center gap-2 px-3 py-1 text-[13px]"
                        :title="`${commit.subject}\n${commit.author} · ${commit.date}`"
                    >
                        <span class="shrink-0 font-mono text-[11px] text-faint">{{ commit.shortHash }}</span>
                        <span class="truncate">{{ commit.subject }}</span>
                        <span v-if="!commit.pushed" class="ml-auto shrink-0 text-warn" title="Not pushed">
                            <ArrowUp :size="12" />
                        </span>
                        <span v-else class="ml-auto shrink-0 text-[11px] text-faint">{{
                            formatTimeAgo(commit.date)
                        }}</span>
                    </div>
                    <button
                        v-if="commits.length && !allCommitsLoaded"
                        type="button"
                        class="w-full px-3 py-1.5 text-left text-xs text-accent hover:underline"
                        :disabled="commitsLoading"
                        @click="loadCommits()"
                    >
                        Load older commits
                    </button>
                </template>
            </div>
        </div>
    </div>
</template>
