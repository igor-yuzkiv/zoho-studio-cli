<script setup lang="ts">
import type { PullChangeRecord, PullGroupChanges } from '@cli/commands/browser/browser.types'
import { History } from '@lucide/vue'
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'

import AppBadge from '@web/components/AppBadge.vue'
import DetailHeader from '@web/components/DetailHeader.vue'
import EmptyState from '@web/components/EmptyState.vue'
import ExplorerItem from '@web/components/ExplorerItem.vue'
import ListDetailLayout from '@web/components/ListDetailLayout.vue'
import { useListSelection } from '@web/composables/useListSelection'
import { useOpenArtifactName } from '@web/composables/useOpenArtifactName'
import { useProjectStore } from '@web/stores/project.store'
import { matchesFilter } from '@web/utils/bundle.utils'
import { formatTimeAgo } from '@web/utils/time.utils'

/** A recorded pull, with the log of the page's run when the page started it. */
type HistoryEntry = {
    id: string
    command: string
    status: 'running' | PullChangeRecord['status']
    source: PullChangeRecord['source']
    startedAt: string
    finishedAt: string | null
    changes: PullGroupChanges[]
    log: string[] | null
}

type HistoryTab = 'changes' | 'log'

const projectStore = useProjectStore()
const filter = ref('')

const entries = computed<HistoryEntry[]>(() => {
    const running: HistoryEntry[] = projectStore.runs
        .filter((run) => run.status === 'running')
        .map((run) => ({
            id: run.id,
            command: run.command,
            status: 'running',
            source: 'browser',
            startedAt: run.startedAt,
            finishedAt: null,
            changes: [],
            log: run.log,
        }))
    // A run saves its record after every group, so one still running already has a record.
    const recorded = projectStore.pullRecords
        .filter((record) => !running.some(({ id }) => id === record.id))
        .map<HistoryEntry>((record) => ({
            ...record,
            log: projectStore.runs.find((run) => run.id === record.id)?.log ?? null,
        }))

    return [...running, ...recorded]
})
const visible = computed(() => entries.value.filter((entry) => matchesFilter(filter.value, entry.command)))

function hasChanges(group: PullGroupChanges) {
    return group.added.length + group.changed.length + group.removed.length > 0
}

/** A record of an earlier version has no status per group, so there an unchanged group says nothing. */
function isWorthShowing(group: PullGroupChanges) {
    return group.status !== undefined || hasChanges(group)
}

function changeCount(entry: HistoryEntry) {
    return entry.changes.reduce(
        (sum, group) => sum + group.added.length + group.changed.length + group.removed.length,
        0
    )
}

const { selected, selectedKey, select, tab, tabs } = useListSelection<HistoryEntry, HistoryTab>(
    entries,
    (entry) => entry.id,
    (entry) => [
        { id: 'changes', label: 'Changes', count: entry ? changeCount(entry) : 0 },
        ...(entry?.log ? [{ id: 'log' as const, label: 'Log', count: entry.log.length }] : []),
    ]
)

useOpenArtifactName(() => selected.value?.command ?? null)

const statusTone = { running: 'accent', done: 'ok', partial: 'warn', failed: 'err', unfinished: 'warn' } as const
const changeKinds = [
    { key: 'added', label: 'Added', tone: 'text-ok' },
    { key: 'changed', label: 'Changed', tone: 'text-warn' },
    { key: 'removed', label: 'Removed', tone: 'text-err' },
] as const
</script>

<template>
    <ListDetailLayout
        v-model:filter="filter"
        width-key="pulls"
        filter-placeholder="Filter pulls"
        noun="pulls"
        :item-count="visible.length"
        :total-count="entries.length"
        empty-message="No pull was recorded yet. Pulls from the page and from the CLI show here."
    >
        <template #list>
            <ExplorerItem
                v-for="entry in visible"
                :key="entry.id"
                :label="entry.command"
                :icon="History"
                :meta="entry.status === 'done' ? formatTimeAgo(entry.startedAt) : entry.status"
                :active="entry.id === selectedKey"
                @click="select(entry)"
            />
        </template>
        <template #detail>
            <template v-if="selected">
                <DetailHeader v-model:tab="tab" :title="selected.command" :tabs="tabs">
                    <template #badges>
                        <AppBadge :tone="statusTone[selected.status]">{{ selected.status }}</AppBadge>
                        <AppBadge>{{ selected.source === 'cli' ? 'CLI' : 'page' }}</AppBadge>
                        <AppBadge>{{ new Date(selected.startedAt).toLocaleString('en') }}</AppBadge>
                        <RouterLink
                            :to="{ name: 'logs', query: { run: selected.id } }"
                            class="text-xs text-accent hover:underline"
                        >
                            Show in Logs
                        </RouterLink>
                    </template>
                </DetailHeader>
                <div class="px-5 py-4">
                    <template v-if="tab === 'changes'">
                        <p v-if="selected.status === 'running'" class="text-muted">The pull is still running.</p>
                        <p v-else-if="!changeCount(selected)" class="mb-4 text-muted">This pull changed nothing.</p>
                        <section
                            v-for="(group, index) in selected.changes.filter(isWorthShowing)"
                            :key="index"
                            class="mb-4"
                            data-testid="pulled-group"
                        >
                            <h3 class="mb-1.5 flex items-center gap-2 font-semibold">
                                {{ group.label }}
                                <AppBadge v-if="group.status" :tone="statusTone[group.status]">{{
                                    group.status
                                }}</AppBadge>
                                <span v-if="!hasChanges(group)" class="text-xs font-normal text-faint">no changes</span>
                            </h3>
                            <div v-if="group.errors?.length" class="home-card mb-2">
                                <div v-for="(error, errorIndex) in group.errors" :key="errorIndex" class="home-row">
                                    <span class="w-16 shrink-0 text-xs text-err">Error</span>
                                    <span v-if="error.name" class="shrink-0 font-medium">{{ error.name }}</span>
                                    <span class="min-w-0 break-words text-muted">{{ error.message }}</span>
                                </div>
                            </div>
                            <div v-if="hasChanges(group)" class="home-card">
                                <template v-for="kind in changeKinds" :key="kind.key">
                                    <div v-for="item in group[kind.key]" :key="item.path" class="home-row">
                                        <span class="w-16 shrink-0 text-xs" :class="kind.tone">{{ kind.label }}</span>
                                        <span class="truncate font-medium">{{ item.name }}</span>
                                        <span class="ml-auto truncate font-mono text-[11px] text-faint">{{
                                            item.path
                                        }}</span>
                                    </div>
                                </template>
                            </div>
                        </section>
                    </template>
                    <pre
                        v-else
                        class="home-card px-4 py-3 font-mono text-xs leading-relaxed whitespace-pre-wrap"
                        >{{ selected.log?.join('\n') }}</pre>
                </div>
            </template>
            <EmptyState v-else title="No pull selected" />
        </template>
    </ListDetailLayout>
</template>
