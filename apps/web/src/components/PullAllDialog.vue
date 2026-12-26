<script setup lang="ts">
import type { ArtifactGroupSummary } from '@cli/commands/browser/browser.types'
import { Download } from '@lucide/vue'
import { computed, nextTick, ref, watch } from 'vue'

import { useProjectStore } from '@web/stores/project.store'
import { useUiStore } from '@web/stores/ui.store'
import { crmNavigation, pullGroupIdsOf } from '@web/utils/navigation'
import { formatCount, formatTimeAgo } from '@web/utils/time.utils'

import AppButton from './AppButton.vue'

const ui = useUiStore()
const projectStore = useProjectStore()

const startButton = ref<{ $el: HTMLElement } | null>(null)
const selectedIds = ref(new Set<string>())
const submitError = ref<string | null>(null)
let focusBeforeOpen: HTMLElement | null = null

/** Every CRM group, under the sidebar section it belongs to; Modules brings its fields and layouts along. */
const sections = computed(() =>
    crmNavigation
        .map(({ title, items }) => ({
            title,
            groups: [...new Set(items.flatMap((item) => item.groupIds.flatMap(pullGroupIdsOf)))]
                .map((id) => projectStore.findGroup('crm', id))
                .filter((group): group is ArtifactGroupSummary => group !== undefined),
        }))
        .filter(({ groups }) => groups.length > 0)
)
const allGroups = computed(() => sections.value.flatMap(({ groups }) => groups))
const selectedGroups = computed(() => allGroups.value.filter((group) => selectedIds.value.has(group.id)))
const countLabel = computed(() => `${selectedGroups.value.length} ${selectedGroups.value.length === 1 ? 'group' : 'groups'}`)
const allSelected = computed(() => selectedGroups.value.length === allGroups.value.length)

watch(
    () => ui.pullAllOpen,
    async (open) => {
        if (!open) {
            focusBeforeOpen?.focus()
            return
        }

        focusBeforeOpen = document.activeElement instanceof HTMLElement ? document.activeElement : null
        selectedIds.value = new Set(allGroups.value.map((group) => group.id))
        submitError.value = null
        await nextTick()
        startButton.value?.$el.focus()
    }
)

function toggle(groupId: string) {
    const next = new Set(selectedIds.value)

    if (!next.delete(groupId)) {
        next.add(groupId)
    }

    selectedIds.value = next
}

function toggleAll() {
    selectedIds.value = allSelected.value ? new Set() : new Set(allGroups.value.map((group) => group.id))
}

async function start() {
    try {
        await projectStore.startPullSequence(selectedGroups.value)
        ui.pullAllOpen = false
        ui.pullPanelOpen = true
    } catch (error) {
        submitError.value = error instanceof Error ? error.message : String(error)
    }
}
</script>

<template>
    <Transition name="fade">
        <div
            v-if="ui.pullAllOpen"
            class="fixed inset-0 z-50 grid place-items-center bg-overlay backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pull-all-title"
            @click.self="ui.pullAllOpen = false"
            @keydown.esc="ui.pullAllOpen = false"
        >
            <div class="w-[480px] max-w-[92vw] rounded-xl border border-line bg-surface shadow-2xl">
                <header class="px-5 pt-[18px] pb-2">
                    <h2 id="pull-all-title" class="text-[17px] font-semibold">Pull all CRM</h2>
                    <p class="text-[13px] text-muted">
                        The checked groups are pulled one after another and recorded in Pull history as one run.
                    </p>
                </header>

                <div class="max-h-[52vh] overflow-auto px-2 pb-2" data-testid="pull-all-groups">
                    <label class="flex cursor-pointer items-center gap-2.5 rounded-md bg-bg px-3 py-1.5 text-[13px]">
                        <input type="checkbox" :checked="allSelected" @change="toggleAll" />
                        <b class="font-semibold">All groups</b>
                        <span class="ml-auto text-xs text-faint">
                            {{ selectedGroups.length }} of {{ allGroups.length }}
                        </span>
                    </label>
                    <template v-for="section in sections" :key="section.title">
                        <div class="px-3 pt-2.5 pb-1 text-[11px] tracking-wider text-faint uppercase">
                            {{ section.title }}
                        </div>
                        <label
                            v-for="group in section.groups"
                            :key="group.id"
                            class="flex cursor-pointer items-center gap-2.5 rounded-md px-3 py-1.5 text-[13px] hover:bg-hover"
                        >
                            <input type="checkbox" :checked="selectedIds.has(group.id)" @change="toggle(group.id)" />
                            {{ group.label }}
                            <span class="font-mono text-[11px] text-faint">{{ formatCount(group.count) }}</span>
                            <span v-if="group.id === 'modules'" class="text-[11px] text-warn">
                                replaces fields and layouts
                            </span>
                            <span class="ml-auto text-xs text-faint" :class="group.count === null && 'text-warn'">
                                {{ formatTimeAgo(group.pulledAt) }}
                            </span>
                        </label>
                    </template>
                </div>

                <p v-if="submitError" class="px-5 pb-2 text-xs text-err">{{ submitError }}</p>

                <footer class="flex items-center gap-2 border-t border-line px-5 py-3.5">
                    <span class="text-xs text-faint">{{ countLabel }} selected</span>
                    <span class="flex-1" />
                    <AppButton @click="ui.pullAllOpen = false">Cancel</AppButton>
                    <AppButton
                        ref="startButton"
                        variant="primary"
                        :disabled="!selectedGroups.length || !!projectStore.currentRun"
                        @click="start"
                    >
                        <Download :size="13" /> Pull {{ countLabel }}
                    </AppButton>
                </footer>
            </div>
        </div>
    </Transition>
</template>
