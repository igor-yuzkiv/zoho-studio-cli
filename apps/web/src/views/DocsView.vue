<script setup lang="ts">
import type { ApiDocsServiceSummary, ApiOperationCard, ApiOperationEntry } from '@cli/commands/browser/browser.types'
import { onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import { api } from '@web/api/api.client'
import ApiOperationCardView from '@web/components/ApiOperationCard.vue'
import EmptyState from '@web/components/EmptyState.vue'
import ExplorerItem from '@web/components/ExplorerItem.vue'
import ListDetailLayout from '@web/components/ListDetailLayout.vue'

/** Long enough to skip the keystrokes of one word, short enough to feel immediate. */
const searchDelayMs = 250

const props = defineProps<{ service?: string }>()
const router = useRouter()
const services = ref<ApiDocsServiceSummary[] | null>(null)
const activeService = ref<string | null>(null)
const query = ref('')
const operations = ref<ApiOperationEntry[]>([])
const selected = ref<ApiOperationCard | null>(null)
const error = ref<string | null>(null)
let searchTimer: ReturnType<typeof setTimeout> | undefined

function errorText(value: unknown): string {
    return value instanceof Error ? value.message : String(value)
}

async function loadOperations() {
    if (!activeService.value) return
    error.value = null
    try {
        operations.value = await api.getApiOperations(activeService.value, query.value.trim())
    } catch (value) {
        error.value = errorText(value)
        operations.value = []
    }
}

async function select(operation: ApiOperationEntry) {
    try {
        selected.value = await api.getApiOperation(operation.service, operation.operationId)
    } catch (value) {
        error.value = errorText(value)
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

watch(query, () => {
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
            :error="error"
        >
            <template #list>
                <p v-if="error" class="px-3 py-2 text-xs text-err">{{ error }}</p>
                <ExplorerItem
                    v-for="operation in operations"
                    :key="`${operation.method} ${operation.path} ${operation.operationId}`"
                    :label="`${operation.method} ${operation.path}`"
                    :meta="operation.operationId"
                    :active="selected?.operationId === operation.operationId && selected?.path === operation.path"
                    mono
                    @click="select(operation)"
                />
                <p v-if="!error && !operations.length" class="px-3 py-2 text-xs text-faint">
                    No operation holds every word.
                </p>
            </template>
            <template #detail>
                <ApiOperationCardView v-if="selected" :card="selected" />
                <EmptyState
                    v-else
                    title="Pick an operation"
                    message="Its scopes, parameters, body and error codes show here."
                />
            </template>
        </ListDetailLayout>
    </div>
</template>
