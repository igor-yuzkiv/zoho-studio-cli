<script setup lang="ts">
import { SquareFunction } from '@lucide/vue'
import { computed, ref } from 'vue'

import { api } from '@web/api/api.client'
import AppBadge from '@web/components/AppBadge.vue'
import CodeViewer from '@web/components/CodeViewer.vue'
import DetailHeader from '@web/components/DetailHeader.vue'
import DetailsRail from '@web/components/DetailsRail.vue'
import EmptyState from '@web/components/EmptyState.vue'
import ExplorerItem from '@web/components/ExplorerItem.vue'
import ExplorerSection from '@web/components/ExplorerSection.vue'
import JsonViewer from '@web/components/JsonViewer.vue'
import ListDetailLayout from '@web/components/ListDetailLayout.vue'
import RelationList from '@web/components/RelationList.vue'
import { useApiData } from '@web/composables/useApiData'
import { useArtifactActions } from '@web/composables/useArtifactActions'
import { useListSelection } from '@web/composables/useListSelection'
import { useOpenArtifactName } from '@web/composables/useOpenArtifactName'
import { useProjectStore } from '@web/stores/project.store'
import { functionCallersRelations } from '@web/utils/crm-relations'
import { bundleEntries, formatDate, joinAbsolutePath, matchesFilter, type BundleEntry } from '@web/utils/bundle.utils'

import { crmArea } from './crm.config'

type FunctionMetadata = {
    id: string
    name: string
    api_name: string
    display_name?: string
    category?: string
    language?: string
    state?: string
    description?: string | null
    modified_time?: string
    modified_by?: { name?: string } | null
    arguments?: { name: string; type: string }[]
}

type FunctionTab = 'code' | 'arguments' | 'metadata'

const projectStore = useProjectStore()
const artifactActions = useArtifactActions()
const group = computed(() => projectStore.findGroup(crmArea, 'functions'))
const filter = ref('')

const { data: bundle, loading, error } = useApiData(() => api.getJson('zoho-crm/functions'))
// "Used by" comes only from what is pulled: function actions of workflow rules.
const { data: actionsBundle } = useApiData(() => api.getJson('zoho-crm/workflow-actions/functions'))
const { data: rulesBundle } = useApiData(() => api.getJson('zoho-crm/workflows'))

const functions = computed(() =>
    bundleEntries<FunctionMetadata>(bundle.value, '.metadata.json').sort((left, right) =>
        left.value.name.localeCompare(right.value.name)
    )
)
const sections = computed(() => {
    const byCategory = new Map<string, BundleEntry<FunctionMetadata>[]>()

    for (const entry of functions.value) {
        if (matchesFilter(filter.value, entry.value.name, entry.value.api_name, entry.value.display_name)) {
            const category = entry.value.category ?? 'other'
            byCategory.set(category, [...(byCategory.get(category) ?? []), entry])
        }
    }

    return [...byCategory.entries()].sort(([left], [right]) => left.localeCompare(right))
})
const visibleCount = computed(() => sections.value.reduce((sum, [, entries]) => sum + entries.length, 0))

const { selected, selectedKey, select, tab, tabs } = useListSelection<BundleEntry<FunctionMetadata>, FunctionTab>(
    functions,
    (entry) => entry.path,
    (entry) => [
        { id: 'code', label: 'Code' },
        { id: 'arguments', label: 'Arguments', count: entry?.value.arguments?.length ?? 0 },
        { id: 'metadata', label: 'Metadata JSON' },
    ],
    { matches: (entry, requested) => requested === entry.path.replace(/\.metadata\.json$/, '.deluge') }
)

const codePath = computed(() => selected.value?.path.replace(/\.metadata\.json$/, '.deluge') ?? null)
const { data: code } = useApiData(
    () => (codePath.value ? api.getFileText(codePath.value) : Promise.resolve('')),
    [codePath]
)

useOpenArtifactName(
    () => (selected.value ? (selected.value.value.display_name ?? selected.value.value.name) : null),
    () => codePath.value
)
</script>

<template>
    <EmptyState
        v-if="group && group.count === null"
        title="Functions were never pulled"
        message="Pull them to browse their code here."
        :group="group"
    />
    <ListDetailLayout
        v-else
        v-model:filter="filter"
        width-key="functions"
        filter-placeholder="Filter functions"
        noun="functions"
        :item-count="visibleCount"
        :total-count="functions.length"
        :loading="loading"
        :error="error"
        empty-message="No functions in this organization."
    >
        <template #list>
            <ExplorerSection
                v-for="[category, entries] in sections"
                :key="category"
                :title="category"
                :count="entries.length"
            >
                <ExplorerItem
                    v-for="entry in entries"
                    :key="entry.path"
                    :label="entry.value.name"
                    :icon="SquareFunction"
                    :meta="entry.value.state === 'active' ? undefined : entry.value.state"
                    :active="entry.path === selectedKey"
                    @click="select(entry)"
                />
            </ExplorerSection>
        </template>
        <template #detail>
            <template v-if="selected">
                <DetailHeader
                    v-model:tab="tab"
                    :title="selected.value.display_name ?? selected.value.name"
                    :api-name="selected.value.api_name"
                    :tabs="tabs"
                    :editor-path="codePath ?? selected.path"
                    :actions="
                        artifactActions({
                            name: selected.value.name,
                            apiName: selected.value.api_name,
                            relativePath: codePath ?? selected.path,
                            group,
                            zohoId: selected.value.id,
                        })
                    "
                >
                    <template #badges>
                        <AppBadge v-if="selected.value.category">{{ selected.value.category }}</AppBadge>
                        <AppBadge :tone="selected.value.state === 'active' ? 'ok' : 'neutral'">
                            {{ selected.value.state ?? 'unknown' }}
                        </AppBadge>
                    </template>
                </DetailHeader>
                <div class="detail-body">
                    <div class="min-w-0 space-y-3">
                        <p v-if="selected.value.description" class="text-muted">{{ selected.value.description }}</p>
                        <CodeViewer v-if="tab === 'code'" :source="code ?? ''" language="deluge" flush />
                        <div
                            v-else-if="tab === 'arguments'"
                            class="rounded-[10px] border border-line bg-surface px-4 py-3"
                        >
                            <p v-if="!selected.value.arguments?.length" class="text-muted">No arguments.</p>
                            <table v-else class="w-full text-[13px]">
                                <thead>
                                    <tr class="text-left text-faint">
                                        <th class="py-1.5 font-medium">Name</th>
                                        <th class="py-1.5 font-medium">Type</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr
                                        v-for="argument in selected.value.arguments"
                                        :key="argument.name"
                                        class="border-t border-line"
                                    >
                                        <td class="py-1.5 font-mono">{{ argument.name }}</td>
                                        <td class="py-1.5 text-muted">{{ argument.type }}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                        <JsonViewer v-else :value="selected.value" flush />
                    </div>
                    <DetailsRail
                        :facts="[
                            { label: 'Category', value: selected.value.category },
                            { label: 'Language', value: selected.value.language },
                            { label: 'State', value: selected.value.state },
                            {
                                label: 'Modified',
                                value: selected.value.modified_time ? formatDate(selected.value.modified_time) : null,
                            },
                            { label: 'By', value: selected.value.modified_by?.name },
                            { label: 'ID', value: selected.value.id, mono: true },
                        ]"
                        :relative-path="codePath ?? selected.path"
                        :absolute-path="joinAbsolutePath(projectStore.project?.dataPath, codePath ?? selected.path)"
                    >
                        <RelationList
                            v-for="relation in functionCallersRelations(selected.value, actionsBundle, rulesBundle)"
                            :key="relation.title"
                            :relation="relation"
                        />
                    </DetailsRail>
                </div>
            </template>
            <EmptyState v-else title="No function selected" />
        </template>
    </ListDetailLayout>
</template>
