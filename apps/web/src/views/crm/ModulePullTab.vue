<script setup lang="ts">
import type { ArtifactGroupSummary } from '@cli/commands/browser/browser.types'
import { Download } from '@lucide/vue'
import { computed, ref, watch } from 'vue'

import AppButton from '@web/components/AppButton.vue'
import { useProjectStore } from '@web/stores/project.store'
import { useUiStore } from '@web/stores/ui.store'
import { formatTimeAgo } from '@web/utils/time.utils'

import { crmArea } from './crm.config'

const props = defineProps<{
    module: string
    /** How many artifacts of a group this module holds, where the screen knows it. */
    countsByGroup: Record<string, number>
}>()

/** The module's own definition; the other groups are checked on purpose. */
const checkedByDefault = new Set(['fields', 'layouts'])

const projectStore = useProjectStore()
const ui = useUiStore()

/** The groups whose pull takes `--module`, in the order the sidebar lists them. */
const groups = computed(() =>
    projectStore.groups.filter(
        (group): group is ArtifactGroupSummary => group.area === crmArea && group.options.includes('module')
    )
)
const checked = ref(new Set<string>())

watch(
    () => props.module,
    () => (checked.value = new Set(groups.value.map(({ id }) => id).filter((id) => checkedByDefault.has(id)))),
    { immediate: true }
)

const selectedGroups = computed(() => groups.value.filter((group) => checked.value.has(group.id)))
const commands = computed(() => selectedGroups.value.map((group) => `${group.command} --module=${props.module}`))

function toggle(groupId: string) {
    const next = new Set(checked.value)

    if (!next.delete(groupId)) {
        next.add(groupId)
    }

    checked.value = next
}

async function pullSelected() {
    try {
        await projectStore.startPullSequence(selectedGroups.value, { module: props.module })
        ui.pullPanelOpen = true
    } catch (error) {
        ui.toast(error instanceof Error ? error.message : String(error))
    }
}

function describe(group: ArtifactGroupSummary): string {
    const count = props.countsByGroup[group.id]
    const pulled = group.pulledAt ? `pulled ${formatTimeAgo(group.pulledAt)}` : 'never pulled'

    return count === undefined ? pulled : `${count} · ${pulled}`
}
</script>

<template>
    <div class="mt-4 max-w-[720px]" data-testid="module-pull">
        <div class="overflow-hidden rounded-[10px] border border-line bg-surface">
            <label
                v-for="group in groups"
                :key="group.id"
                class="flex cursor-pointer items-center gap-2.5 border-b border-line px-3.5 py-2 text-[13px] last:border-0 hover:bg-hover"
            >
                <input type="checkbox" :checked="checked.has(group.id)" @change="toggle(group.id)" />
                {{ group.label }}
                <span class="ml-auto text-xs text-faint">{{ describe(group) }}</span>
            </label>
        </div>
        <div class="mt-3 flex flex-wrap items-center gap-2">
            <AppButton
                variant="primary"
                size="sm"
                :disabled="!selectedGroups.length || !!projectStore.currentRun"
                @click="pullSelected"
            >
                <Download :size="13" /> Pull selected for {{ module }}
            </AppButton>
            <span class="font-mono text-[11.5px] text-faint" data-testid="module-pull-commands">
                {{ commands.join(' · ') }}
            </span>
        </div>
    </div>
</template>
