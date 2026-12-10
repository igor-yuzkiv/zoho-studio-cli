<script setup lang="ts">
import type { ApiDocsServiceSummary, ApiOperationCard, ApiOperationEntry } from '@cli/commands/browser/browser.types'
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import { api } from '@web/api/api.client'
import ApiOperationCardView from '@web/components/ApiOperationCard.vue'
import EmptyState from '@web/components/EmptyState.vue'
import ExplorerItem from '@web/components/ExplorerItem.vue'
import ExplorerSection from '@web/components/ExplorerSection.vue'
import { useOpenArtifactName } from '@web/composables/useOpenArtifactName'
import { useRouteQuery } from '@web/composables/useRouteQuery'
import ListDetailLayout from '@web/components/ListDetailLayout.vue'

/** Long enough to skip the keystrokes of one word, short enough to feel immediate. */
const searchDelayMs = 250

const props = defineProps<{ service?: string }>()
const router = useRouter()
const services = ref<ApiDocsServiceSummary[] | null>(null)
const activeService = ref<string | null>(null)
// The search and the open operation live in the address, so the palette can open one directly.
const requestedQuery = useRouteQuery('q')
const requestedOperation = useRouteQuery('op')
const query = ref(requestedQuery.value ?? '')
const operationLoading = ref(false)
const operationsLoading = ref(false)
const operations = ref<ApiOperationEntry[]>([])
const selected = ref<ApiOperationCard | null>(null)
const error = ref<string | null>(null)
let searchTimer: ReturnType<typeof setTimeout> | undefined
/** Only the newest list request may write the list; a slower older answer is dropped. */
let operationsRequest = 0

function errorText(value: unknown): string {
    return value instanceof Error ? value.message : String(value)
}

async function loadOperations() {
    if (!activeService.value) return
    const request = ++operationsRequest
    error.value = null
    operationsLoading.value = true
    try {
        const loaded = await api.getApiOperations(activeService.value, query.value.trim())
        if (request !== operationsRequest) return
        operations.value = loaded
        const requested =
            operations.value.find((operation) => operation.operationId === requestedOperation.value) ??
            (selected.value ? undefined : operations.value[0])
        if (requested && selected.value?.operationId !== requested.operationId) void select(requested)
    } catch (value) {
        if (request !== operationsRequest) return
        error.value = errorText(value)
        operations.value = []
    } finally {
        if (request === operationsRequest) operationsLoading.value = false
    }
}

/** Operations grouped by the first segment of their path, the API resource. */
const resources = computed(() => {
    const byResource = new Map<string, ApiOperationEntry[]>()

    for (const operation of operations.value) {
        const resource = operation.path.split('/').filter(Boolean)[0] ?? '/'
        byResource.set(resource, [...(byResource.get(resource) ?? []), operation])
    }

    return [...byResource.entries()].sort(([left], [right]) => left.localeCompare(right))
})

useOpenArtifactName(() => (selected.value ? `${selected.value.method} ${selected.value.path}` : null))

async function select(operation: ApiOperationEntry) {
    requestedOperation.value = operation.operationId
    operationLoading.value = true
    try {
        const loaded = await api.getApiOperation(operation.service, operation.operationId)
        if (requestedOperation.value === operation.operationId) selected.value = loaded
    } catch (value) {
        error.value = errorText(value)
    } finally {
        operationLoading.value = false
    }
}

/** The service is picked in the sidebar; without one in the address, the first built service opens. */
function selectService(requested: string | undefined) {
    const built = services.value?.filter((candidate) => candidate.built) ?? []
    const match = built.find((candidate) => candidate.name === requested)

    if (match) {
        activeService.value = match.name
    } else if (built[0]) {
        void router.replace({ name: 'docs', params: { service: built[0].name } })
    }
}

watch(() => props.service, selectService)

watch(activeService, () => {
    selected.value = null
    void loadOperations()
})

watch(requestedQuery, (value) => {
    if ((value ?? '') !== query.value.trim()) query.value = value ?? ''
})

watch(query, (value) => {
    requestedQuery.value = value.trim() || null
    clearTimeout(searchTimer)
    searchTimer = setTimeout(() => void loadOperations(), searchDelayMs)
})

onMounted(async () => {
    try {
        services.value = await api.getApiDocsServices()
        selectService(props.service)
    } catch (value) {
        error.value = errorText(value)
    }
})
</script>

<template>
    <EmptyState v-if="error && !services" title="Agent docs could not be read" :message="error" />
    <EmptyState
        v-else-if="services && !services.some((candidate) => candidate.built)"
        title="No agent docs yet"
        message='Install them with "bun run setup" in the zoho-studio clone.'
    />
    <div v-else-if="services" class="flex h-full min-h-0 flex-col">
        <ListDetailLayout
            v-model:filter="query"
            class="min-h-0 flex-1"
            width-key="docs"
            filter-placeholder="Search operations"
            noun="operations"
            :item-count="operations.length"
            :loading="operationsLoading"
            :error="error"
            :empty-message="
                query.trim() ? `No operation holds every word of “${query.trim()}”.` : 'This service has no operations.'
            "
        >
            <template #list>
                <ExplorerSection
                    v-for="[resource, entries] in resources"
                    :key="resource"
                    :title="resource"
                    :count="entries.length"
                >
                    <ExplorerItem
                        v-for="operation in entries"
                        :key="`${operation.method} ${operation.path} ${operation.operationId}`"
                        :label="`${operation.method} ${operation.path}`"
                        :active="selected?.operationId === operation.operationId && selected?.path === operation.path"
                        mono
                        @click="select(operation)"
                    />
                </ExplorerSection>
            </template>
            <template #detail>
                <div v-if="operationLoading && !selected" class="space-y-2 p-6" aria-label="Loading the operation">
                    <div v-for="index in 5" :key="index" class="h-4 animate-pulse rounded bg-surface-2" />
                </div>
                <ApiOperationCardView v-else-if="selected" :card="selected" :class="operationLoading && 'opacity-60'" />
                <EmptyState
                    v-else
                    title="Pick an operation"
                    message="Its scopes, parameters, body and error codes show here."
                />
            </template>
        </ListDetailLayout>
    </div>
</template>
