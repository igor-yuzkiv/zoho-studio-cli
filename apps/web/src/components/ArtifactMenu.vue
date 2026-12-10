<script setup lang="ts">
import { Ellipsis } from '@lucide/vue'
import { onUnmounted, ref, watch, type Component } from 'vue'

export type ArtifactAction = { label: string; icon: Component; run: () => void; shortcut?: string; separated?: boolean }

/** The "More actions" menu of an artifact: everything one does with it that is not its primary action. */
defineProps<{ actions: ArtifactAction[] }>()
const open = ref(false)
const root = ref<HTMLElement | null>(null)

function closeOnOutsideClick(event: MouseEvent) {
    if (!root.value?.contains(event.target as Node)) open.value = false
}

watch(open, (value) =>
    value
        ? document.addEventListener('mousedown', closeOnOutsideClick)
        : document.removeEventListener('mousedown', closeOnOutsideClick)
)
onUnmounted(() => document.removeEventListener('mousedown', closeOnOutsideClick))
</script>

<template>
    <div ref="root" class="relative" @keydown.esc="open = false">
        <button
            type="button"
            class="grid size-7 place-items-center rounded-md border border-line bg-surface text-muted hover:bg-hover hover:text-fg"
            aria-label="More actions"
            aria-haspopup="menu"
            :aria-expanded="open"
            @click="open = !open"
        >
            <Ellipsis :size="15" />
        </button>
        <div
            v-if="open"
            class="absolute top-full right-0 z-40 mt-1 w-64 rounded-lg border border-line bg-surface p-1 shadow-xl"
            role="menu"
        >
            <template v-for="action in actions" :key="action.label">
                <hr v-if="action.separated" class="my-1 border-line" />
                <button
                    type="button"
                    role="menuitem"
                    class="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[13px] hover:bg-hover"
                    @click="((open = false), action.run())"
                >
                    <component :is="action.icon" :size="14" class="shrink-0 text-faint" />
                    {{ action.label }}
                    <kbd v-if="action.shortcut" class="ml-auto font-mono text-[10.5px] text-faint">{{
                        action.shortcut
                    }}</kbd>
                </button>
            </template>
        </div>
    </div>
</template>
