<script setup lang="ts">
import type { ApiOperationField } from '@cli/commands/browser/browser.types'

defineProps<{ fields: ApiOperationField[] }>()
</script>

<template>
    <ul class="space-y-1">
        <li v-for="field in fields" :key="field.name">
            <div class="flex flex-wrap items-baseline gap-x-2">
                <span class="font-mono text-[13px]">{{ field.name }}</span>
                <span v-if="field.type" class="font-mono text-xs text-faint">{{ field.type }}</span>
                <span v-if="field.required" class="text-xs text-warn">required</span>
                <span v-if="field.enum" class="font-mono text-xs text-muted">{{ field.enum.join(' | ') }}</span>
            </div>
            <p v-if="field.description" class="text-xs text-muted">{{ field.description }}</p>
            <ApiFieldTree v-if="field.fields.length" :fields="field.fields" class="mt-1 border-l border-line pl-4" />
        </li>
    </ul>
</template>
