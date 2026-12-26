<script setup lang="ts">
import type { LogLevel } from '@cli/commands/browser/browser.types'
import { X } from '@lucide/vue'
import { computed, ref } from 'vue'

import type { LogFilters } from '@web/api/api.client'
import LogList from '@web/components/LogList.vue'
import { useRouteQuery } from '@web/composables/useRouteQuery'

/** In the address, so a link opens the log on one run or on its errors. */
const level = useRouteQuery('level')
const command = useRouteQuery('command')
const run = useRouteQuery('run')

const levels: { value: LogLevel; label: string }[] = [
    { value: 'error', label: 'Errors only' },
    { value: 'warn', label: 'Warnings and errors' },
    { value: 'info', label: 'Info and above' },
]

const loggedCommands = ref<string[]>([])
/** The chosen command stays in the list even when its lines are already deleted. */
const commands = computed(() => [...new Set([...loggedCommands.value, ...(command.value ? [command.value] : [])])])
const filters = computed<LogFilters>(() => ({
    level: levels.find(({ value }) => value === level.value)?.value ?? null,
    command: command.value,
    run: run.value,
}))

function chosenValue(event: Event) {
    return (event.target as HTMLSelectElement).value || null
}
</script>

<template>
    <section class="mx-auto flex h-full max-w-[1180px] flex-col gap-3 px-7 py-6" data-testid="logs">
        <div class="flex flex-wrap items-center gap-2 text-[13px]">
            <h1 class="mr-auto text-[17px] font-semibold">Logs</h1>
            <button
                v-if="run"
                type="button"
                class="flex items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 py-1 hover:bg-hover"
                aria-label="Show every run"
                @click="run = null"
            >
                One run only <X :size="13" />
            </button>
            <select
                aria-label="Level"
                class="rounded-md border border-line bg-surface px-2 py-1"
                :value="filters.level ?? ''"
                @change="level = chosenValue($event)"
            >
                <option value="">All levels</option>
                <option v-for="option in levels" :key="option.value" :value="option.value">{{ option.label }}</option>
            </select>
            <select
                aria-label="Command"
                class="rounded-md border border-line bg-surface px-2 py-1"
                :value="command ?? ''"
                @change="command = chosenValue($event)"
            >
                <option value="">All commands</option>
                <option v-for="name in commands" :key="name" :value="name">{{ name }}</option>
            </select>
        </div>
        <LogList :filters="filters" @commands="loggedCommands = $event" />
    </section>
</template>
