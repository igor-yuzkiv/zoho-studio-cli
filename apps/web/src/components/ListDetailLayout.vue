<script setup lang="ts">
import { ArrowDown, ArrowUp, Search, X } from '@lucide/vue'
import { computed, onMounted, onUnmounted, ref } from 'vue'

const props = withDefaults(
    defineProps<{
        /** Remembers the list width per screen. */
        widthKey: string
        filterPlaceholder?: string
        /** Items shown after the filter. */
        itemCount: number
        /** Items before the filter; the footer says "3 of 40" while filtering. */
        totalCount?: number
        loading?: boolean
        error?: string | null
        /** What to say when the group has no items at all. */
        emptyMessage?: string
        noun?: string
    }>(),
    {
        filterPlaceholder: 'Filter',
        totalCount: undefined,
        loading: false,
        error: null,
        emptyMessage: 'Nothing here yet.',
        noun: 'items',
    }
)
const filter = defineModel<string>('filter', { default: '' })

const minWidth = 200
const maxWidth = 640
const defaultWidth = 300
const storageKey = computed(() => `zoho-studio:list-width:${props.widthKey}`)
const width = ref(Number(localStorage.getItem(storageKey.value)) || defaultWidth)
const listElement = ref<HTMLElement | null>(null)
const filterInput = ref<HTMLInputElement | null>(null)

const total = computed(() => props.totalCount ?? props.itemCount)
const state = computed(() => {
    if (props.loading && total.value === 0) return 'loading'
    if (props.error) return 'error'
    if (total.value === 0) return 'empty'
    if (props.itemCount === 0) return 'no-match'
    return 'ready'
})

function startResize(event: PointerEvent) {
    const startX = event.clientX
    const startWidth = width.value
    const move = (moveEvent: PointerEvent) => {
        width.value = Math.min(maxWidth, Math.max(minWidth, startWidth + moveEvent.clientX - startX))
    }
    const stop = () => {
        localStorage.setItem(storageKey.value, String(width.value))
        window.removeEventListener('pointermove', move)
        window.removeEventListener('pointerup', stop)
        window.removeEventListener('pointercancel', stop)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', stop)
    window.addEventListener('pointercancel', stop)
}

function resizeBy(step: number) {
    width.value = Math.min(maxWidth, Math.max(minWidth, width.value + step))
    localStorage.setItem(storageKey.value, String(width.value))
}

function items() {
    return Array.from(listElement.value?.querySelectorAll<HTMLElement>('[data-explorer-item]') ?? [])
}

/** Arrow keys, Home and End move the selection through the visible items, the way an IDE explorer does. */
function moveTo(target: 'next' | 'previous' | 'first' | 'last') {
    const list = items()
    const activeIndex = list.findIndex((item) => item.dataset.active === 'true')
    const index = {
        next: Math.min(list.length - 1, activeIndex + 1),
        previous: Math.max(0, activeIndex - 1),
        first: 0,
        last: list.length - 1,
    }[target]
    const next = list[index]

    next?.click()
    next?.focus()
    next?.scrollIntoView({ block: 'nearest' })
}

function focusList(event: KeyboardEvent) {
    event.preventDefault()
    ;(items().find((item) => item.dataset.active === 'true') ?? items()[0])?.focus()
}

/** `/` focuses the filter from anywhere on the screen, unless you are typing somewhere else. */
function onKeydown(event: KeyboardEvent) {
    const target = event.target as HTMLElement | null
    const typing = target?.closest('input, textarea, select, [contenteditable="true"]')

    if (event.key === '/' && !typing && !event.ctrlKey && !event.metaKey) {
        event.preventDefault()
        filterInput.value?.focus()
        filterInput.value?.select()
    }
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
    <div class="grid h-full" :style="{ gridTemplateColumns: `${width}px minmax(0, 1fr)` }">
        <div class="relative flex min-h-0 flex-col border-r border-line bg-surface" data-testid="list-pane">
            <div class="flex items-center gap-1.5 border-b border-line p-2">
                <label
                    class="flex h-7 min-w-0 flex-1 items-center gap-1.5 rounded-md border border-line px-2 focus-within:border-accent"
                >
                    <Search :size="13" class="shrink-0 text-faint" />
                    <input
                        ref="filterInput"
                        v-model="filter"
                        class="min-w-0 flex-1 bg-transparent text-[13px] outline-none"
                        :placeholder="filterPlaceholder"
                        :aria-label="filterPlaceholder"
                        @keydown.down="focusList"
                        @keydown.esc="filter = ''"
                    />
                    <kbd v-if="!filter" class="rounded border border-line px-1 font-mono text-[10px] text-faint">/</kbd>
                    <button
                        v-else
                        type="button"
                        class="text-faint hover:text-fg"
                        aria-label="Clear the filter"
                        @click="filter = ''"
                    >
                        <X :size="13" />
                    </button>
                </label>
                <slot name="list-tools" />
            </div>

            <div
                ref="listElement"
                class="min-h-0 flex-1 overflow-auto py-1"
                :aria-busy="loading"
                @keydown.down.prevent="moveTo('next')"
                @keydown.up.prevent="moveTo('previous')"
                @keydown.home.prevent="moveTo('first')"
                @keydown.end.prevent="moveTo('last')"
            >
                <div v-if="state === 'loading'" class="space-y-2 p-3" data-state="loading" aria-label="Loading">
                    <div v-for="index in 6" :key="index" class="h-4 animate-pulse rounded bg-surface-2" />
                </div>
                <div
                    v-else-if="state === 'error'"
                    class="m-2 rounded-md bg-err-soft p-3 text-[13px] text-err"
                    data-state="error"
                    role="alert"
                >
                    <b class="block font-semibold">Could not read this list</b>
                    {{ error }}
                </div>
                <div v-else-if="state === 'empty'" class="p-4 text-[13px] text-muted" data-state="empty">
                    <slot name="empty">{{ emptyMessage }}</slot>
                </div>
                <div v-else-if="state === 'no-match'" class="p-4 text-[13px] text-muted" data-state="no-match">
                    Nothing matches “{{ filter }}”.
                    <button type="button" class="text-accent hover:underline" @click="filter = ''">
                        Clear the filter
                    </button>
                </div>
                <slot v-else name="list" />
            </div>

            <div
                class="flex items-center gap-2 border-t border-line px-2.5 py-1.5 text-[11px] text-faint"
                data-testid="list-footer"
            >
                <span>
                    <template v-if="filter && itemCount !== total">{{ itemCount }} of {{ total }} {{ noun }}</template>
                    <template v-else>{{ total }} {{ total === 1 ? noun.replace(/s$/, '') : noun }}</template>
                </span>
                <span class="ml-auto inline-flex items-center gap-0.5">
                    <ArrowUp :size="10" /><ArrowDown :size="10" /> move · / filter
                </span>
            </div>

            <div
                class="absolute top-0 -right-[3px] bottom-0 z-10 w-1.5 cursor-col-resize hover:bg-accent/40 focus-visible:bg-accent/40"
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize the list"
                :aria-valuenow="width"
                :aria-valuemin="minWidth"
                :aria-valuemax="maxWidth"
                tabindex="0"
                @pointerdown.prevent="startResize"
                @keydown.left.prevent="resizeBy(-20)"
                @keydown.right.prevent="resizeBy(20)"
            />
        </div>
        <div class="flex min-h-0 min-w-0 flex-col overflow-auto">
            <slot name="detail" />
        </div>
    </div>
</template>
