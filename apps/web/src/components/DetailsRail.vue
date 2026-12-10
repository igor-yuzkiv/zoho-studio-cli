<script setup lang="ts">
import CopyButton from './CopyButton.vue'

export type DetailFact = { label: string; value: string | null | undefined; mono?: boolean }

/** The right rail of an artifact: metadata, its file, and its relations, so a wide screen is not a narrow strip. */
defineProps<{ facts: DetailFact[]; relativePath?: string; absolutePath?: string }>()
</script>

<template>
    <aside class="space-y-4 rounded-[10px] border border-line bg-surface p-3.5 text-[13px]" data-testid="details-rail">
        <section>
            <h4 class="mb-2 text-[11px] tracking-wider text-faint uppercase">Details</h4>
            <dl class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 gap-y-1.5">
                <template v-for="fact in facts.filter((candidate) => candidate.value)" :key="fact.label">
                    <dt class="text-faint">{{ fact.label }}</dt>
                    <dd class="truncate" :class="fact.mono && 'font-mono text-xs'" :title="fact.value ?? undefined">
                        {{ fact.value }}
                    </dd>
                </template>
            </dl>
        </section>
        <section v-if="relativePath">
            <h4 class="mb-2 text-[11px] tracking-wider text-faint uppercase">File</h4>
            <div class="group flex items-start gap-1">
                <span class="min-w-0 font-mono text-xs [overflow-wrap:anywhere]" :title="absolutePath"
                    ><template v-for="(segment, index) in relativePath.split('/')" :key="index"
                        ><template v-if="index">/<wbr /></template>{{ segment }}</template
                    ></span
                >
                <CopyButton :value="absolutePath ?? relativePath" what="path" />
            </div>
        </section>
        <slot />
    </aside>
</template>
