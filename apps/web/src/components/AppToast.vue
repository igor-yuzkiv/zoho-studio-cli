<script setup lang="ts">
import { useUiStore } from '@web/stores/ui.store'

const ui = useUiStore()
</script>

<template>
    <Transition name="fade">
        <div
            v-if="ui.toastMessage"
            class="fixed bottom-4 left-1/2 z-[60] max-w-[min(640px,90vw)] -translate-x-1/2 truncate rounded-md bg-fg px-3.5 py-1.5 text-xs text-bg shadow-lg"
            role="status"
        >
            {{ ui.toastMessage }}
        </div>
    </Transition>
</template>
