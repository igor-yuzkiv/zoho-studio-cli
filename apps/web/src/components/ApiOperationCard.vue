<script setup lang="ts">
import type { ApiOperationCard } from '@cli/commands/browser/browser.types'

import ApiFieldTree from './ApiFieldTree.vue'
import AppBadge from './AppBadge.vue'
import CopyPathButton from './CopyPathButton.vue'
import DetailHeader from './DetailHeader.vue'

defineProps<{ card: ApiOperationCard }>()

function statusTone(status: string): 'ok' | 'warn' | 'err' | 'neutral' {
    if (status.startsWith('2')) return 'ok'
    if (status.startsWith('4')) return 'warn'
    if (status.startsWith('5')) return 'err'
    return 'neutral'
}
</script>

<template>
    <div>
        <DetailHeader :title="`${card.method} ${card.path}`" :subtitle="`${card.service} · ${card.operationId}`" mono>
            <template #badges>
                <AppBadge v-for="scope in card.scopes" :key="scope" tone="accent">{{ scope }}</AppBadge>
                <AppBadge v-if="!card.scopes.length">scopes not stated in the spec</AppBadge>
            </template>
            <template #actions>
                <CopyPathButton :path="card.operationId" label="Copy id" />
            </template>
        </DetailHeader>

        <div class="space-y-6 px-6 py-4">
            <p v-if="card.description" class="text-muted">{{ card.description }}</p>

            <section v-if="card.parameters.length">
                <h2 class="mb-2 text-xs font-semibold tracking-wide text-faint uppercase">Parameters</h2>
                <table class="w-full text-[13px]">
                    <tbody>
                        <tr v-for="parameter in card.parameters" :key="`${parameter.in}:${parameter.name}`" class="border-t border-line align-top">
                            <td class="py-1.5 pr-3 font-mono">{{ parameter.name }}</td>
                            <td class="py-1.5 pr-3 font-mono text-xs text-faint">{{ parameter.in }}</td>
                            <td class="py-1.5 pr-3 text-xs text-warn">{{ parameter.required ? 'required' : '' }}</td>
                            <td class="py-1.5 text-xs text-muted">{{ parameter.description }}</td>
                        </tr>
                    </tbody>
                </table>
            </section>

            <section v-for="body in card.body" :key="body.contentType">
                <h2 class="mb-2 text-xs font-semibold tracking-wide text-faint uppercase">Body · {{ body.contentType }}</h2>
                <ApiFieldTree :fields="body.fields" />
            </section>

            <section>
                <h2 class="mb-2 text-xs font-semibold tracking-wide text-faint uppercase">Responses</h2>
                <div v-for="response in card.responses" :key="response.status" class="border-t border-line py-2">
                    <div class="flex items-baseline gap-2">
                        <AppBadge :tone="statusTone(response.status)">{{ response.status }}</AppBadge>
                        <span class="text-[13px]">{{ response.description }}</span>
                    </div>
                    <ul v-if="response.codes.length" class="mt-1 ml-12 font-mono text-xs text-muted">
                        <li v-for="code in response.codes" :key="code">{{ code }}</li>
                    </ul>
                </div>
            </section>

            <section v-if="card.markdownPath" class="flex items-center gap-2 text-xs text-muted">
                Full schemas in Zoho's markdown of the operation
                <CopyPathButton :path="card.markdownPath" />
            </section>
        </div>
    </div>
</template>
