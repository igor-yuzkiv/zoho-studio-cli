<script setup lang="ts">
import { Copy } from '@lucide/vue'

import { useUiStore } from '@web/stores/ui.store'

/** A quiet copy icon next to a name or a path; it brightens on hover of its row (`group`). */
const props = defineProps<{ value: string; what: string }>()
const ui = useUiStore()
</script>

<template>
    <button
        type="button"
        class="inline-grid size-5 shrink-0 place-items-center rounded text-faint opacity-60 group-hover:opacity-100 hover:bg-hover hover:text-fg focus-visible:opacity-100"
        :aria-label="`Copy ${what}`"
        :title="`Copy ${what}`"
        @click.stop="ui.copyText(props.value, what)"
    >
        <Copy :size="12" />
    </button>
</template>
