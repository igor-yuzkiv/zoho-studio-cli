<script setup lang="ts">
import EmptyState from '@web/components/EmptyState.vue'
import AppBadge from '@web/components/AppBadge.vue'
import { useProjectStore } from '@web/stores/project.store'
import { formatTimeAgo } from '@web/utils/time.utils'

const projectStore = useProjectStore()
</script>

<template>
    <EmptyState
        v-if="projectStore.runs.length === 0"
        title="No pulls yet"
        message="Pulls started from this page show here with their log."
    />
    <ul v-else class="m-5 divide-y divide-line rounded-[10px] border border-line bg-surface">
        <li v-for="run in projectStore.runs" :key="run.id" class="flex items-center gap-3 px-4 py-2">
            <span class="font-mono text-[13px]">{{ run.command }}</span>
            <AppBadge>{{ run.status }}</AppBadge>
            <span class="ml-auto text-xs text-faint">{{ formatTimeAgo(run.startedAt) }}</span>
        </li>
    </ul>
</template>
