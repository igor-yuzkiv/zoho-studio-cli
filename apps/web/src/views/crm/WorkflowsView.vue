<script setup lang="ts">
import { Workflow } from '@lucide/vue'
import { computed, ref } from 'vue'

import { api } from '@web/api/api.client'
import AppBadge from '@web/components/AppBadge.vue'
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
import { ruleActionsRelation } from '@web/utils/crm-relations'
import { bundleEntries, formatDate, joinAbsolutePath, matchesFilter, type BundleEntry } from '@web/utils/bundle.utils'

import { crmArea } from './crm.config'
import type { WorkflowRule } from './crm.types'
import WorkflowDetail from './WorkflowDetail.vue'

const projectStore = useProjectStore()
const artifactActions = useArtifactActions()
const group = computed(() => projectStore.findGroup(crmArea, 'workflows'))
const filter = ref('')

const { data: bundle, loading, error } = useApiData(() => api.getJson('zoho-crm/workflows'))
const { data: actionsBundle } = useApiData(() => api.getJson('zoho-crm/workflow-actions'))

const workflows = computed(() =>
    bundleEntries<WorkflowRule>(bundle.value).sort((left, right) => left.value.name.localeCompare(right.value.name))
)
const sections = computed(() => {
    const byModule = new Map<string, BundleEntry<WorkflowRule>[]>()

    for (const entry of workflows.value) {
        if (matchesFilter(filter.value, entry.value.name, entry.value.module?.api_name)) {
            const moduleName = entry.value.module?.api_name ?? '—'
            byModule.set(moduleName, [...(byModule.get(moduleName) ?? []), entry])
        }
    }

    return [...byModule.entries()].sort(([left], [right]) => left.localeCompare(right))
})
const visibleCount = computed(() => sections.value.reduce((sum, [, entries]) => sum + entries.length, 0))

const { selected, selectedKey, select, tab, tabs } = useListSelection<BundleEntry<WorkflowRule>, 'flow' | 'json'>(
    workflows,
    (entry) => entry.path,
    () => [
        { id: 'flow', label: 'Flow' },
        { id: 'json', label: 'JSON' },
    ]
)

useOpenArtifactName(
    () => selected.value?.value.name,
    () => selected.value?.path
)
</script>

<template>
    <EmptyState v-if="group && group.count === null" title="Workflow rules were never pulled" :group="group" />
    <ListDetailLayout
        v-else
        v-model:filter="filter"
        width-key="workflows"
        filter-placeholder="Filter rules by name or module"
        noun="rules"
        :item-count="visibleCount"
        :total-count="workflows.length"
        :loading="loading"
        :error="error"
        empty-message="No workflow rules in this organization."
    >
        <template #list>
            <ExplorerSection
                v-for="[moduleName, entries] in sections"
                :key="moduleName"
                :title="moduleName"
                :count="entries.length"
            >
                <ExplorerItem
                    v-for="entry in entries"
                    :key="entry.path"
                    :label="entry.value.name"
                    :icon="Workflow"
                    :meta="entry.value.status?.active ? undefined : 'off'"
                    :active="entry.path === selectedKey"
                    @click="select(entry)"
                />
            </ExplorerSection>
        </template>
        <template #detail>
            <template v-if="selected">
                <DetailHeader
                    v-model:tab="tab"
                    :title="selected.value.name"
                    :context="selected.value.module?.api_name"
                    :tabs="tabs"
                    :editor-path="selected.path"
                    :actions="
                        artifactActions({
                            name: selected.value.name,
                            relativePath: selected.path,
                            group,
                            module: selected.value.module?.api_name,
                        })
                    "
                >
                    <template #badges>
                        <AppBadge :tone="selected.value.status?.active ? 'ok' : 'neutral'">
                            {{ selected.value.status?.active ? 'active' : 'inactive' }}
                        </AppBadge>
                        <AppBadge v-if="selected.value.execute_when?.type">
                            {{ selected.value.execute_when.type.replace(/_/g, ' ') }}
                        </AppBadge>
                    </template>
                </DetailHeader>
                <div class="detail-body">
                    <div class="min-w-0 space-y-3">
                        <p v-if="selected.value.description" class="text-muted">{{ selected.value.description }}</p>
                        <WorkflowDetail v-if="tab === 'flow'" :workflow="selected.value" class="!p-0" />
                        <JsonViewer v-else :value="selected.value" flush />
                    </div>
                    <DetailsRail
                        :facts="[
                            { label: 'Module', value: selected.value.module?.api_name },
                            { label: 'Runs on', value: selected.value.execute_when?.type?.replace(/_/g, ' ') },
                            { label: 'Status', value: selected.value.status?.active ? 'active' : 'inactive' },
                            {
                                label: 'Modified',
                                value: selected.value.modified_time ? formatDate(selected.value.modified_time) : null,
                            },
                            { label: 'ID', value: selected.value.id, mono: true },
                        ]"
                        :relative-path="selected.path"
                        :absolute-path="joinAbsolutePath(projectStore.project?.dataPath, selected.path)"
                    >
                        <RelationList :relation="ruleActionsRelation(selected.value, actionsBundle)" />
                    </DetailsRail>
                </div>
            </template>
            <EmptyState v-else title="No workflow rules" />
        </template>
    </ListDetailLayout>
</template>
