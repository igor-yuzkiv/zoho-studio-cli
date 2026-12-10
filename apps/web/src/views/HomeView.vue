<script setup lang="ts">
import type { ArtifactGroupSummary, PullChangeRecord } from '@cli/commands/browser/browser.types'
import { CircleAlert, Download, Search, SquareCode } from '@lucide/vue'
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'

import AppButton from '@web/components/AppButton.vue'
import CopyButton from '@web/components/CopyButton.vue'
import { useProjectStore } from '@web/stores/project.store'
import { useUiStore } from '@web/stores/ui.store'
import { groupIcon } from '@web/utils/group-icons'
import { crmNavigation, pullGroupIdsOf, studioScreens } from '@web/utils/navigation'
import { groupGitChanges } from '@web/utils/git-changes'
import { artifactKindLabel, readRecentArtifacts } from '@web/utils/recent-artifacts'
import { formatCount, formatTimeAgo } from '@web/utils/time.utils'

/** A group older than this is worth pulling again; Needs attention says so. */
const staleAfterDays = 14
const changedLimit = 6

const projectStore = useProjectStore()
const ui = useUiStore()

const recent = ref(readRecentArtifacts())
const confirmPullAll = ref(false)
const confirmButton = ref<{ $el: HTMLElement } | null>(null)
let focusBeforeConfirm: HTMLElement | null = null

function closeOnEscape(event: KeyboardEvent) {
    if (event.key === 'Escape') confirmPullAll.value = false
}

watch(confirmPullAll, async (open) => {
    if (open) {
        focusBeforeConfirm = document.activeElement instanceof HTMLElement ? document.activeElement : null
        document.addEventListener('keydown', closeOnEscape)
        await nextTick()
        confirmButton.value?.$el.focus()
    } else {
        document.removeEventListener('keydown', closeOnEscape)
        focusBeforeConfirm?.focus()
    }
})
onUnmounted(() => document.removeEventListener('keydown', closeOnEscape))

const organization = computed(() => projectStore.project?.organization ?? null)
const organizationName = computed(() => String(organization.value?.company_name ?? projectStore.project?.name ?? ''))
const crmGroups = computed(() => projectStore.groups.filter((group) => group.area === 'crm'))
const totalArtifacts = computed(() => crmGroups.value.reduce((sum, group) => sum + (group.count ?? 0), 0))
/** The data folder sits in the project folder; the project's name is what you recognize. */
const projectFolder = computed(() => projectStore.project?.dataPath.split(/[\\/]/).slice(-2, -1)[0] ?? '')
const lastPulledAt = computed(
    () =>
        crmGroups.value
            .map((group) => group.pulledAt)
            .filter((time): time is string => time !== null)
            .sort()
            .at(-1) ?? null
)

const shortcutLabel = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K'

function groupsOf(ids: string[]): ArtifactGroupSummary[] {
    return ids.map((id) => projectStore.findGroup('crm', id)).filter((group) => group !== undefined)
}

/** One row per sidebar item; a row that pulls several groups shows each count and time. */
const freshness = computed(() =>
    crmNavigation.map(({ title, items }) => ({
        title,
        rows: items.map((item) => {
            const groups = groupsOf(pullGroupIdsOf(item.groupIds[0]!))
            return {
                id: item.id,
                label: groups.length > 1 ? groups.map((group) => group.label).join(' · ') : item.label,
                counts: groups.map((group) => formatCount(group.count)).join(' · '),
                pulled: [...new Set(groups.map((group) => formatTimeAgo(group.pulledAt)))].join(' · '),
                neverPulled: groups.some((group) => group.count === null),
                groups,
            }
        }),
    }))
)

function pullRow(groups: ArtifactGroupSummary[]) {
    const [onlyGroup] = groups
    if (groups.length === 1 && onlyGroup) {
        ui.openPullDialog(onlyGroup)
    } else {
        void projectStore.startPullSequence(groups).then(() => (ui.pullPanelOpen = true))
    }
}

function pullAll() {
    confirmPullAll.value = false
    void projectStore.startPullAll('crm').then(() => (ui.pullPanelOpen = true))
}

const lastRecord = computed(() => projectStore.pullRecords[0] ?? null)
const lastChanges = computed(() =>
    (lastRecord.value?.changes ?? []).flatMap((group) => [
        ...group.added.map((item) => ({ kind: 'added' as const, item, group })),
        ...group.changed.map((item) => ({ kind: 'changed' as const, item, group })),
        ...group.removed.map((item) => ({ kind: 'removed' as const, item, group })),
    ])
)
const changeMarks = {
    added: { label: '+ added', tone: 'text-ok' },
    changed: { label: '~ changed', tone: 'text-warn' },
    removed: { label: '− removed', tone: 'text-err' },
}

function changeCount(record: PullChangeRecord) {
    return record.changes.reduce(
        (sum, group) => sum + group.added.length + group.changed.length + group.removed.length,
        0
    )
}

type Issue = {
    key: string
    tone: 'err' | 'warn'
    title: string
    detail: string
    recordId?: string
    groups: ArtifactGroupSummary[]
}

/** The newest record of each group decides whether its last pull failed. */
const issues = computed<Issue[]>(() => {
    const list: Issue[] = []
    const seenGroups = new Set<string>()

    for (const record of projectStore.pullRecords) {
        const fresh = record.groups.filter((id) => !seenGroups.has(id))
        record.groups.forEach((id) => seenGroups.add(id))
        if (record.status === 'done' || fresh.length === 0) continue
        list.push({
            key: `record:${record.id}`,
            tone: record.status === 'failed' ? 'err' : 'warn',
            title: `${record.command} ${record.status === 'failed' ? 'failed' : 'finished with errors'}`,
            detail: formatTimeAgo(record.finishedAt),
            recordId: record.id,
            groups: groupsOf(fresh),
        })
    }

    const staleBefore = Date.now() - staleAfterDays * 24 * 3600 * 1000
    const failedGroups = new Set(list.flatMap((issue) => issue.groups.map((group) => group.id)))
    for (const group of crmGroups.value.filter((candidate) => !failedGroups.has(candidate.id))) {
        if (group.count === null) {
            list.push({
                key: `never:${group.id}`,
                tone: 'warn',
                title: `${group.label} never pulled`,
                detail: 'Nothing to browse yet',
                groups: [group],
            })
        } else if (group.pulledAt && new Date(group.pulledAt).getTime() < staleBefore) {
            list.push({
                key: `stale:${group.id}`,
                tone: 'warn',
                title: `${group.label} pulled ${formatTimeAgo(group.pulledAt)}`,
                detail: `older than ${staleAfterDays} days`,
                groups: [group],
            })
        }
    }

    return list
})

/** CLI runs keep no log of their own; their output is in the project log. */
function logTabOf(recordId: string) {
    return projectStore.runs.some((run) => run.changesId === recordId) ? 'log' : 'project-log'
}

const git = computed(() => (projectStore.git.available ? projectStore.git : null))
const gitSections = computed(() =>
    git.value ? groupGitChanges(git.value.changes, projectStore.artifactIndex ?? [], projectStore.groups) : []
)
const gitPreviewLimit = 3

const builtServices = computed(() => projectStore.docsServices.filter((service) => service.built).length)
</script>

<template>
    <section class="mx-auto grid max-w-[1180px] gap-6 px-7 py-6 xl:grid-cols-[minmax(0,1fr)_340px]" data-testid="home">
        <div class="flex flex-wrap items-end justify-between gap-6 xl:col-span-2">
            <div class="min-w-0">
                <h1 class="text-[22px] font-semibold tracking-tight">{{ organizationName }}</h1>
                <div class="mt-0.5 flex flex-wrap items-center gap-1.5 text-muted">
                    <span v-if="organization?.id">CRM org {{ organization.id }} ·</span>
                    <span class="font-mono text-xs" :title="projectStore.project?.dataPath">{{ projectFolder }}</span>
                    <CopyButton v-if="projectStore.project" :value="projectStore.project.dataPath" what="path" />
                </div>
            </div>
            <dl class="flex gap-7 text-[13px]">
                <div>
                    <dt class="text-faint">Artifacts</dt>
                    <dd class="font-medium">{{ formatCount(totalArtifacts) }}</dd>
                </div>
                <div>
                    <dt class="text-faint">Last pull</dt>
                    <dd class="font-medium">{{ formatTimeAgo(lastPulledAt) }}</dd>
                </div>
                <div v-if="organization?.time_zone">
                    <dt class="text-faint">Time zone</dt>
                    <dd class="font-medium">{{ organization.time_zone }}</dd>
                </div>
            </dl>
        </div>

        <button
            type="button"
            class="flex h-11 items-center gap-2.5 rounded-[10px] border border-line bg-surface px-4 text-[15px] text-faint hover:border-faint xl:col-span-2"
            @click="ui.paletteOpen = true"
        >
            <Search :size="17" />
            Jump to anything — functions, modules, rules, API operations
            <kbd class="ml-auto rounded border border-line px-1 font-mono text-[11px]">{{ shortcutLabel }}</kbd>
        </button>

        <div class="flex min-w-0 flex-col gap-5">
            <section aria-labelledby="home-recent">
                <h2 id="home-recent" class="home-heading">Recently opened</h2>
                <div class="home-card">
                    <p v-if="!recent.length" class="px-4 py-3 text-muted">
                        Artifacts you open show here, so you can get back to them.
                    </p>
                    <RouterLink
                        v-for="entry in recent"
                        :key="`${entry.groupId}:${entry.name}`"
                        :to="entry.route"
                        class="home-row"
                    >
                        <component :is="groupIcon(entry.groupId)" :size="14" class="shrink-0 text-faint" />
                        <span class="truncate font-medium">{{ entry.name }}</span>
                        <span class="shrink-0 rounded bg-surface-2 px-1.5 text-[11px] text-muted">{{
                            artifactKindLabel(entry.groupId)
                        }}</span>
                        <span class="ml-auto shrink-0 text-xs text-faint">{{ formatTimeAgo(entry.openedAt) }}</span>
                    </RouterLink>
                </div>
            </section>

            <section aria-labelledby="home-changes">
                <h2 id="home-changes" class="home-heading">
                    Changed by the last pull
                    <span v-if="lastRecord" class="ml-auto font-normal tracking-normal normal-case">
                        {{ lastRecord.command }} · {{ formatTimeAgo(lastRecord.finishedAt) }}
                    </span>
                </h2>
                <div class="home-card">
                    <p v-if="!lastRecord" class="px-4 py-3 text-muted">No pull was recorded yet.</p>
                    <p v-else-if="!lastChanges.length" class="px-4 py-3 text-muted">The last pull changed nothing.</p>
                    <div
                        v-for="change in lastChanges.slice(0, changedLimit)"
                        :key="`${change.kind}:${change.item.path}`"
                        class="home-row"
                    >
                        <span class="w-20 shrink-0 font-mono text-xs" :class="changeMarks[change.kind].tone">{{
                            changeMarks[change.kind].label
                        }}</span>
                        <span class="truncate font-medium">{{ change.item.name }}</span>
                        <span class="shrink-0 rounded bg-surface-2 px-1.5 text-[11px] text-muted">{{
                            change.group.label
                        }}</span>
                    </div>
                    <RouterLink
                        v-if="lastRecord && lastChanges.length > changedLimit"
                        :to="{ name: 'pulls', query: { path: lastRecord.id } }"
                        class="home-row text-accent"
                    >
                        + {{ lastChanges.length - changedLimit }} more
                    </RouterLink>
                </div>
            </section>

            <section aria-labelledby="home-freshness">
                <h2 id="home-freshness" class="home-heading">
                    Data freshness
                    <AppButton
                        size="sm"
                        class="ml-auto tracking-normal normal-case"
                        :disabled="!!projectStore.currentRun"
                        @click="confirmPullAll = true"
                    >
                        <Download :size="13" /> Pull all CRM…
                    </AppButton>
                </h2>
                <div class="home-card">
                    <table class="w-full text-[13px]" data-testid="freshness">
                        <thead>
                            <tr class="text-left text-xs text-faint">
                                <th class="px-4 py-2 font-medium">Group</th>
                                <th class="px-2 py-2 font-medium">Items</th>
                                <th class="px-2 py-2 font-medium">Pulled</th>
                                <th />
                            </tr>
                        </thead>
                        <tbody v-for="section in freshness" :key="section.title">
                            <tr>
                                <td
                                    colspan="4"
                                    class="bg-surface-2 px-4 py-1 text-[11px] tracking-wider text-faint uppercase"
                                >
                                    {{ section.title }}
                                </td>
                            </tr>
                            <tr v-for="row in section.rows" :key="row.id" class="border-t border-line">
                                <td class="px-4 py-1.5">{{ row.label }}</td>
                                <td class="px-2 py-1.5 font-mono text-xs">{{ row.counts }}</td>
                                <td class="px-2 py-1.5 text-muted" :class="row.neverPulled && 'text-warn'">
                                    {{ row.pulled }}
                                </td>
                                <td class="px-4 py-1.5 text-right">
                                    <button
                                        type="button"
                                        class="text-accent hover:underline disabled:opacity-50"
                                        :disabled="!!projectStore.currentRun"
                                        :aria-label="`Pull ${row.label}`"
                                        @click="pullRow(row.groups)"
                                    >
                                        Pull
                                    </button>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </section>
        </div>

        <div class="flex min-w-0 flex-col gap-5">
            <section aria-labelledby="home-attention">
                <h2 id="home-attention" class="home-heading">Needs attention</h2>
                <div class="home-card" data-testid="needs-attention">
                    <p v-if="!issues.length" class="px-4 py-3 text-muted">Everything is pulled and fresh.</p>
                    <div
                        v-for="issue in issues"
                        :key="issue.key"
                        class="flex gap-2.5 border-t border-line px-4 py-2.5 first:border-t-0"
                    >
                        <CircleAlert
                            :size="15"
                            class="mt-0.5 shrink-0"
                            :class="issue.tone === 'err' ? 'text-err' : 'text-warn'"
                        />
                        <div class="min-w-0 text-[13px]">
                            <b class="block font-medium">{{ issue.title }}</b>
                            <span class="text-xs text-faint">{{ issue.detail }}</span>
                            <div class="mt-0.5 flex gap-3 text-xs">
                                <RouterLink
                                    v-if="issue.recordId"
                                    :to="{
                                        name: 'pulls',
                                        query: { path: issue.recordId, tab: logTabOf(issue.recordId) },
                                    }"
                                    class="text-accent hover:underline"
                                >
                                    Open log
                                </RouterLink>
                                <button
                                    v-if="issue.groups.length"
                                    type="button"
                                    class="text-accent hover:underline disabled:opacity-50"
                                    :disabled="!!projectStore.currentRun"
                                    @click="pullRow(issue.groups)"
                                >
                                    {{ issue.recordId ? 'Retry' : `Pull ${issue.groups[0]!.label.toLowerCase()}` }}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <section v-if="git" aria-labelledby="home-git">
                <h2 id="home-git" class="home-heading">
                    Git
                    <span class="ml-auto font-normal tracking-normal normal-case">
                        {{ git.branch ?? 'detached HEAD'
                        }}<template v-if="git.ahead"> · {{ git.ahead }} not pushed</template>
                    </span>
                </h2>
                <div class="home-card" data-testid="home-git">
                    <p v-if="!git.changes.length" class="px-4 py-3 text-muted">Everything is committed.</p>
                    <div v-for="section in gitSections.slice(0, gitPreviewLimit)" :key="section.title" class="home-row">
                        <b class="shrink-0 font-medium">{{ section.title }} · {{ section.items.length }}</b>
                        <span class="truncate text-xs text-faint">{{
                            section.items.map((item) => item.label).join(', ')
                        }}</span>
                    </div>
                    <button
                        v-if="git.changes.length"
                        type="button"
                        class="home-row w-full text-left text-accent"
                        @click.stop="ui.gitOpen = true"
                    >
                        Review {{ git.changes.length }} {{ git.changes.length === 1 ? 'file' : 'files' }}
                    </button>
                </div>
            </section>

            <section aria-labelledby="home-studio">
                <h2 id="home-studio" class="home-heading">Studio</h2>
                <div class="grid grid-cols-2 gap-2">
                    <RouterLink :to="{ name: 'widgets' }" class="home-tile">
                        <component :is="studioScreens.widgets.icon" :size="16" class="text-faint" />
                        <span
                            ><b class="block font-medium">Widgets</b
                            ><span class="text-xs text-faint"
                                >{{ projectStore.widgetCount ?? 0 }} registered</span
                            ></span
                        >
                    </RouterLink>
                    <RouterLink :to="{ name: 'docs' }" class="home-tile">
                        <component :is="studioScreens.docs.icon" :size="16" class="text-faint" />
                        <span
                            ><b class="block font-medium">API docs</b
                            ><span class="text-xs text-faint">{{ builtServices }} services</span></span
                        >
                    </RouterLink>
                    <button
                        v-if="projectStore.project?.editorAvailable"
                        type="button"
                        class="home-tile text-left"
                        @click="ui.openInEditor('')"
                    >
                        <SquareCode :size="16" class="text-faint" />
                        <span
                            ><b class="block font-medium">Open in VS Code</b
                            ><span class="text-xs text-faint">project folder</span></span
                        >
                    </button>
                    <RouterLink :to="{ name: 'pulls' }" class="home-tile">
                        <component :is="studioScreens.pulls.icon" :size="16" class="text-faint" />
                        <span
                            ><b class="block font-medium">Pull history</b
                            ><span class="text-xs text-faint">{{ projectStore.pullRecords.length }} runs</span></span
                        >
                    </RouterLink>
                </div>
            </section>

            <section aria-labelledby="home-pulls">
                <h2 id="home-pulls" class="home-heading">Recent pulls</h2>
                <div class="home-card">
                    <p v-if="!projectStore.pullRecords.length" class="px-4 py-3 text-muted">No pulls yet.</p>
                    <RouterLink
                        v-for="record in projectStore.pullRecords.slice(0, 5)"
                        :key="record.id"
                        :to="{ name: 'pulls', query: { path: record.id } }"
                        class="home-row"
                    >
                        <span
                            class="size-1.5 shrink-0 rounded-full"
                            :class="{
                                'bg-ok': record.status === 'done',
                                'bg-warn': record.status === 'partial',
                                'bg-err': record.status === 'failed',
                            }"
                        />
                        <span class="truncate font-mono text-xs" :title="record.command">{{ record.command }}</span>
                        <span class="shrink-0 text-xs text-faint">{{ changeCount(record) }} changes</span>
                        <span class="ml-auto shrink-0 text-xs text-faint">{{ formatTimeAgo(record.finishedAt) }}</span>
                    </RouterLink>
                </div>
            </section>
        </div>

        <div
            v-if="confirmPullAll"
            class="fixed inset-0 z-50 grid place-items-center bg-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pull-all-title"
            @click.self="confirmPullAll = false"
            @keydown.tab.prevent
        >
            <div class="w-[460px] max-w-[92vw] rounded-xl border border-line bg-surface p-5 shadow-2xl">
                <h2 id="pull-all-title" class="text-[17px] font-semibold">Pull all CRM groups?</h2>
                <ul class="mt-2 list-disc space-y-1 pl-5 text-[13px] text-muted">
                    <li>
                        {{ crmGroups.length }} groups are pulled one after another; a large organization takes minutes.
                    </li>
                    <li>The local files of every group are replaced with what Zoho returns.</li>
                    <li>Each pull is recorded in Pull history with what it changed.</li>
                </ul>
                <div class="mt-4 flex justify-end gap-2">
                    <AppButton @click="confirmPullAll = false">Cancel</AppButton>
                    <AppButton ref="confirmButton" variant="primary" @click="pullAll"
                        ><Download :size="13" /> Pull all</AppButton
                    >
                </div>
            </div>
        </div>
    </section>
</template>
