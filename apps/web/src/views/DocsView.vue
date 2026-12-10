<script setup lang="ts">
import type { ApiDocsServiceSummary, ApiOperationCard, ApiOperationEntry } from '@cli/commands/browser/browser.types'
import { onMounted, ref, watch } from 'vue'

import { api } from '@web/api/api.client'
import ApiOperationCardView from '@web/components/ApiOperationCard.vue'
import EmptyState from '@web/components/EmptyState.vue'
import ExplorerItem from '@web/components/ExplorerItem.vue'
import ListDetailLayout from '@web/components/ListDetailLayout.vue'
import { formatCount } from '@web/utils/time.utils'

/** Long enough to skip the keystrokes of one word, short enough to feel immediate. */
const searchDelayMs = 250

const services = ref<ApiDocsServiceSummary[] | null>(null)
const service = ref<string | null>(null)
const query = ref('')
const operations = ref<ApiOperationEntry[]>([])
const selected = ref<ApiOperationCard | null>(null)
const error = ref<string | null>(null)
let searchTimer: ReturnType<typeof setTimeout> | undefined

function errorText(value: unknown): string {
    return value instanceof Error ? value.message : String(value)
}

async function loadOperations() {
    if (!service.value) return
    error.value = null
    try {
        operations.value = await api.getApiOperations(service.value, query.value.trim())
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

watch(service, () => {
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
        service.value = services.value.find((candidate) => candidate.built)?.name ?? null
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
        <div class="flex flex-wrap gap-2 border-b border-line bg-surface px-4 py-2" role="tablist" aria-label="Services">
            <button
                v-for="candidate in services"
                :key="candidate.name"
                type="button"
                role="tab"
                class="rounded-full border px-3 py-0.5 text-[13px]"
                :class="[
                    service === candidate.name ? 'border-accent bg-accent text-on-accent' : 'border-line hover:bg-hover',
                    !candidate.built && 'cursor-not-allowed opacity-50',
                ]"
                :aria-selected="service === candidate.name"
                :disabled="!candidate.built"
                :title="candidate.built ? candidate.title : `${candidate.title}: not built — run bun run setup`"
                @click="service = candidate.name"
            >
                {{ candidate.title.replace('Zoho ', '') }}
                <span class="ml-1 font-mono text-[11px] opacity-70">{{ candidate.built ? formatCount(candidate.operationCount) : '—' }}</span>
            </button>
        </div>

        <ListDetailLayout v-model:filter="query" class="min-h-0 flex-1" list-width="380px" filter-placeholder="Search operations…" :item-count="operations.length">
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
                <p v-if="!error && !operations.length" class="px-3 py-2 text-xs text-faint">No operation holds every word.</p>
            </template>
            <template #detail>
                <ApiOperationCardView v-if="selected" :card="selected" />
                <EmptyState v-else title="Pick an operation" message="Its scopes, parameters, body and error codes show here." />
            </template>
        </ListDetailLayout>
    </div>
</template>
