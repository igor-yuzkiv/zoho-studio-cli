<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { Download } from '@lucide/vue'
import { api } from '@web/api/api.client'
import AppBadge from '@web/components/AppBadge.vue'
import AppButton from '@web/components/AppButton.vue'
import CodeViewer from '@web/components/CodeViewer.vue'
import DetailHeader from '@web/components/DetailHeader.vue'
import DetailsRail, { type DetailFact } from '@web/components/DetailsRail.vue'
import EmptyState from '@web/components/EmptyState.vue'
import JsonViewer from '@web/components/JsonViewer.vue'
import ListDetailLayout from '@web/components/ListDetailLayout.vue'
import RelationList from '@web/components/RelationList.vue'
import ExplorerItem from '@web/components/ExplorerItem.vue'
import ExplorerSection from '@web/components/ExplorerSection.vue'
import { useApiData } from '@web/composables/useApiData'
import { useArtifactActions } from '@web/composables/useArtifactActions'
import { useListSelection } from '@web/composables/useListSelection'
import { useOpenArtifactName } from '@web/composables/useOpenArtifactName'
import { useProjectStore } from '@web/stores/project.store'
import { groupIcon } from '@web/utils/group-icons'
import { bundleEntries, formatDate, joinAbsolutePath, matchesFilter, type BundleEntry } from '@web/utils/bundle.utils'
import type { CodeLanguage } from '@web/utils/highlight.utils'
import type { Relation } from '@web/utils/crm-relations'
import type { JsonBundle } from '@cli/commands/browser/browser.types'
import { languageOfFile } from '@web/utils/highlight.utils'

import { crmArea } from './crm.config'

type ArtifactRecord = {
    name?: string
    display_label?: string
    description?: string | null
    modified_time?: string | null
    state?: string
    pick_list_values?: { display_value: string; actual_value?: string }[]
    [key: string]: unknown
}

/** How one artifact group is read: which files are artifacts, and where their source sits. */
export type ArtifactListConfig = {
    groupId: string
    relativePath: string
    /** Files that describe one artifact each. */
    metadataSuffix: string
    /** Maps an artifact's metadata path to the source file next to it, when it has one. */
    sourcePathOf?: (entry: BundleEntry<ArtifactRecord>) => string | null
    /** Without it, the language follows the source file's extension. */
    sourceLanguage?: CodeLanguage
    /** Lists artifacts under the folder they sit in, such as the action type or the module. */
    sectionOf?: (entry: BundleEntry<ArtifactRecord>) => string
    isArtifact?: (entry: BundleEntry<ArtifactRecord>) => boolean
    /** A short hint shown at the end of the explorer row. */
    metaOf?: (entry: BundleEntry<ArtifactRecord>) => string | undefined
    /** Other folders whose artifacts this one relates to, read next to the list. */
    relatedPaths?: string[]
    relationsOf?: (entry: BundleEntry<ArtifactRecord>, related: Record<string, JsonBundle | null>) => Relation[]
    /** Chips above the list that narrow it; the first one shows everything. */
    filters?: { label: string; matches: (entry: BundleEntry<ArtifactRecord>) => boolean }[]
    /** Badges beside the title; without it the state and the row hint are shown. */
    badgesOf?: (entry: BundleEntry<ArtifactRecord>) => string[]
    /** The Details rail; without it the group, module, state, modified time and id. */
    factsOf?: (entry: BundleEntry<ArtifactRecord>, context: { pulledAt: string | null }) => DetailFact[]
    /** What the group's pull needs besides `--id` to pull this artifact alone. */
    pullOptionsOf?: (entry: BundleEntry<ArtifactRecord>) => { type?: string }
    /** A button in the header for the selected artifact, when it has one. */
    headerActionOf?: (entry: BundleEntry<ArtifactRecord>) => { label: string; run: () => Promise<void> } | null
}

const props = defineProps<{ config: ArtifactListConfig }>()

type ArtifactTab = 'source' | 'values' | 'json'

const route = useRoute()
const router = useRouter()
const projectStore = useProjectStore()
const artifactActions = useArtifactActions()
const group = computed(() => projectStore.findGroup(crmArea, props.config.groupId))
const filter = ref('')
const activeFilter = ref(0)

const {
    data: bundle,
    loading,
    error,
} = useApiData(() => api.getJson(props.config.relativePath), [() => props.config.relativePath])

const entries = computed(() =>
    bundleEntries<ArtifactRecord>(bundle.value, props.config.metadataSuffix)
        .filter((entry) => props.config.isArtifact?.(entry) ?? true)
        .sort((left, right) => labelOf(left).localeCompare(labelOf(right)))
)

const sections = computed(() => {
    const chip = props.config.filters?.[activeFilter.value]
    const visible = entries.value.filter(
        (entry) => matchesFilter(filter.value, labelOf(entry), entry.path) && (chip?.matches(entry) ?? true)
    )
    const bySection = new Map<string, BundleEntry<ArtifactRecord>[]>()

    for (const entry of visible) {
        const section = props.config.sectionOf?.(entry) ?? ''
        bySection.set(section, [...(bySection.get(section) ?? []), entry])
    }

    return [...bySection.entries()].sort(([left], [right]) => left.localeCompare(right))
})

const { data: relatedBundles } = useApiData(
    async () =>
        Object.fromEntries(
            await Promise.all(
                (props.config.relatedPaths ?? []).map(async (path) => [path, await api.getJson(path).catch(() => null)])
            )
        ) as Record<string, JsonBundle | null>,
    [() => props.config.relatedPaths]
)

const icon = computed(() => groupIcon(props.config.groupId))
const visibleCount = computed(() => sections.value.reduce((sum, [, sectionEntries]) => sum + sectionEntries.length, 0))

const { selected, selectedKey, select, tab, tabs } = useListSelection<BundleEntry<ArtifactRecord>, ArtifactTab>(
    entries,
    (entry) => entry.path,
    (entry) => [
        ...(entry && sourcePathOfEntry(entry) ? [{ id: 'source' as const, label: 'Source' }] : []),
        ...(entry?.value.pick_list_values
            ? [{ id: 'values' as const, label: 'Values', count: entry.value.pick_list_values.length }]
            : []),
        { id: 'json' as const, label: 'JSON' },
    ],
    { matches: (entry, requested) => sourcePathOfEntry(entry) === requested }
)

const sourcePath = computed(() => (selected.value ? sourcePathOfEntry(selected.value) : null))
useOpenArtifactName(
    () => (selected.value ? labelOf(selected.value) : null),
    () => sourcePath.value ?? selected.value?.path
)
const sourceLanguage = computed(() => props.config.sourceLanguage ?? languageOfFile(sourcePath.value ?? ''))

// Older links name an action by its name and type folder; they are turned into the path the list keys on.
watch(
    [entries, () => route.query],
    () => {
        const { name, type, path } = route.query
        if (typeof name !== 'string' || typeof path === 'string') return

        const match = entries.value.find(
            (entry) => labelOf(entry) === name && (typeof type !== 'string' || entry.directory.endsWith(`/${type}`))
        )
        if (match)
            void router.replace({ query: { ...route.query, name: undefined, type: undefined, path: match.path } })
    },
    { immediate: true }
)

const { data: source } = useApiData(
    () => (sourcePath.value ? api.getFileText(sourcePath.value) : Promise.resolve('')),
    [sourcePath]
)

const headerAction = computed(() => (selected.value ? (props.config.headerActionOf?.(selected.value) ?? null) : null))
const headerActionRunning = ref(false)

async function runHeaderAction() {
    if (!headerAction.value) return

    headerActionRunning.value = true
    try {
        await headerAction.value.run()
    } finally {
        headerActionRunning.value = false
    }
}

function defaultFacts(entry: BundleEntry<ArtifactRecord>): DetailFact[] {
    return [
        { label: 'Group', value: props.config.sectionOf?.(entry) },
        { label: 'Module', value: moduleOf(entry) },
        { label: 'State', value: entry.value.state },
        { label: 'Modified', value: entry.value.modified_time ? formatDate(entry.value.modified_time) : null },
        { label: 'ID', value: typeof entry.value.id === 'string' ? entry.value.id : null, mono: true },
    ]
}

function labelOf(entry: BundleEntry<ArtifactRecord>): string {
    return entry.value.name ?? entry.value.display_label ?? entry.fileName.replace(/\.(metadata\.)?json$/, '')
}

function sourcePathOfEntry(entry: BundleEntry<ArtifactRecord>) {
    return props.config.sourcePathOf?.(entry) ?? null
}

/** Widgets carry their id as `widgets_id`; every other pulled record as `id`. */
function zohoIdOf(entry: BundleEntry<ArtifactRecord>): string | undefined {
    const id = entry.value.id ?? entry.value.widgets_id

    return typeof id === 'string' || typeof id === 'number' ? String(id) : undefined
}

function moduleOf(entry: BundleEntry<ArtifactRecord>): string | undefined {
    const module = entry.value.module as { api_name?: unknown } | undefined
    return typeof module?.api_name === 'string' ? module.api_name : undefined
}
</script>

<template>
    <EmptyState v-if="group && group.count === null" :title="`${group.label} were never pulled`" :group="group" />
    <ListDetailLayout
        v-else
        v-model:filter="filter"
        :width-key="config.groupId"
        :filter-placeholder="`Filter ${group?.label.toLowerCase() ?? 'items'}`"
        :noun="group?.label.toLowerCase() ?? 'items'"
        :item-count="visibleCount"
        :total-count="entries.length"
        :loading="loading"
        :error="error"
        :empty-message="`No ${group?.label.toLowerCase() ?? 'items'} in this organization.`"
    >
        <template #list>
            <div v-if="config.filters" class="flex flex-wrap gap-1 px-2 pb-1.5" data-testid="list-chips">
                <button
                    v-for="(chip, index) in config.filters"
                    :key="chip.label"
                    type="button"
                    class="rounded-full border px-2 py-0.5 text-xs"
                    :class="index === activeFilter ? 'border-fg text-fg' : 'border-line text-faint hover:text-fg'"
                    :aria-pressed="index === activeFilter"
                    @click="activeFilter = index"
                >
                    {{ chip.label }}
                </button>
            </div>
            <template v-for="[section, sectionEntries] in sections" :key="section">
                <ExplorerSection v-if="section" :title="section" :count="sectionEntries.length">
                    <ExplorerItem
                        v-for="entry in sectionEntries"
                        :key="entry.path"
                        :label="labelOf(entry)"
                        :icon="icon"
                        :meta="config.metaOf?.(entry)"
                        :active="entry.path === selectedKey"
                        @click="select(entry)"
                    />
                </ExplorerSection>
                <template v-else>
                    <ExplorerItem
                        v-for="entry in sectionEntries"
                        :key="entry.path"
                        :label="labelOf(entry)"
                        :icon="icon"
                        :meta="config.metaOf?.(entry)"
                        :active="entry.path === selectedKey"
                        :indent="-1"
                        @click="select(entry)"
                    />
                </template>
            </template>
        </template>
        <template #detail>
            <template v-if="selected">
                <DetailHeader
                    v-model:tab="tab"
                    :title="labelOf(selected)"
                    :api-name="typeof selected.value.api_name === 'string' ? selected.value.api_name : undefined"
                    :context="config.sectionOf?.(selected)"
                    :tabs="tabs"
                    :editor-path="sourcePath ?? selected.path"
                    :actions="
                        artifactActions({
                            name: labelOf(selected),
                            apiName: typeof selected.value.api_name === 'string' ? selected.value.api_name : undefined,
                            relativePath: sourcePath ?? selected.path,
                            group,
                            zohoId: zohoIdOf(selected),
                            pullOptions: config.pullOptionsOf?.(selected),
                        })
                    "
                >
                    <template v-if="headerAction" #actions>
                        <AppButton size="sm" :disabled="headerActionRunning" @click="runHeaderAction">
                            <Download :size="13" /> {{ headerAction.label }}
                        </AppButton>
                    </template>
                    <template #badges>
                        <template v-if="config.badgesOf">
                            <AppBadge v-for="badge in config.badgesOf(selected)" :key="badge">{{ badge }}</AppBadge>
                        </template>
                        <template v-else>
                            <AppBadge
                                v-if="selected.value.state"
                                :tone="selected.value.state === 'active' ? 'ok' : 'neutral'"
                            >
                                {{ selected.value.state }}
                            </AppBadge>
                            <AppBadge v-if="config.metaOf?.(selected)">{{ config.metaOf(selected) }}</AppBadge>
                        </template>
                    </template>
                </DetailHeader>
                <div class="detail-body">
                    <div class="min-w-0 space-y-3">
                        <p v-if="selected.value.description" class="text-muted">{{ selected.value.description }}</p>
                        <CodeViewer v-if="tab === 'source'" :source="source ?? ''" :language="sourceLanguage" flush />
                        <ul
                            v-else-if="tab === 'values'"
                            class="divide-y divide-line rounded-[10px] border border-line bg-surface px-4 py-1"
                        >
                            <li
                                v-for="(value, index) in selected.value.pick_list_values ?? []"
                                :key="index"
                                class="group flex items-center gap-3 py-1.5 text-[13px]"
                            >
                                {{ value.display_value }}
                                <span
                                    v-if="value.actual_value && value.actual_value !== value.display_value"
                                    class="ml-auto font-mono text-xs text-faint"
                                >
                                    {{ value.actual_value }}
                                </span>
                            </li>
                        </ul>
                        <JsonViewer v-else :value="selected.value" flush />
                    </div>
                    <DetailsRail
                        :facts="
                            config.factsOf?.(selected, { pulledAt: group?.pulledAt ?? null }) ?? defaultFacts(selected)
                        "
                        :relative-path="sourcePath ?? selected.path"
                        :absolute-path="joinAbsolutePath(projectStore.project?.dataPath, sourcePath ?? selected.path)"
                    >
                        <RelationList
                            v-for="relation in config.relationsOf?.(selected, relatedBundles ?? {}) ?? []"
                            :key="relation.title"
                            :relation="relation"
                        />
                    </DetailsRail>
                </div>
            </template>
            <EmptyState v-else title="Nothing selected" />
        </template>
    </ListDetailLayout>
</template>
