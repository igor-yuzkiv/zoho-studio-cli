<script setup lang="ts">
import { RouterLink } from 'vue-router'

import type { Relation } from '@web/utils/crm-relations'

defineProps<{ relation: Relation }>()
</script>

<template>
    <section :data-relation="relation.title">
        <h4 class="mb-1.5 text-[11px] tracking-wider text-faint uppercase">
            {{ relation.title }} <span class="font-mono normal-case">{{ relation.links.length }}</span>
        </h4>
        <p v-if="!relation.links.length" class="text-xs text-faint">{{ relation.empty }}</p>
        <ul v-else class="space-y-1">
            <li v-for="(link, index) in relation.links" :key="index" class="flex min-w-0 items-baseline gap-1.5">
                <RouterLink v-if="link.to" :to="link.to" class="truncate text-accent hover:underline">{{ link.label }}</RouterLink>
                <span v-else class="truncate" title="Not pulled">{{ link.label }}</span>
                <span v-if="link.hint" class="shrink-0 text-xs text-faint">{{ link.hint }}</span>
            </li>
        </ul>
    </section>
</template>
