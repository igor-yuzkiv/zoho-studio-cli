<script setup lang="ts" generic="TTab extends string">
import { SquareCode } from '@lucide/vue'
import { computed } from 'vue'

import { artifactProjectPath } from '@web/composables/useArtifactActions'
import { useProjectStore } from '@web/stores/project.store'
import { useUiStore } from '@web/stores/ui.store'
import { artifactGitStatus } from '@web/utils/git-changes'

import AppButton from './AppButton.vue'
import ArtifactMenu, { type ArtifactAction } from './ArtifactMenu.vue'
import CopyButton from './CopyButton.vue'

/**
 * The head of an artifact: its API name and display name, each with a copy button, pills for type
 * and state, actions on the right, and the tabs below.
 */
const props = defineProps<{
    title: string
    apiName?: string
    /** A line above the title when the artifact has no API name, e.g. the folder it sits in. */
    context?: string
    actions?: ArtifactAction[]
    tabs?: { id: TTab; label: string; count?: number }[]
    /** The artifact's file relative to `data/`; with VS Code available, it gets the primary Open button. */
    editorPath?: string
}>()
const projectStore = useProjectStore()
const ui = useUiStore()
const tab = defineModel<TTab>('tab')

const gitStatus = computed(() => {
    const git = projectStore.git
    if (!props.editorPath || !git.available) return null
    return artifactGitStatus(props.editorPath, git.changes, projectStore.artifactIndex ?? [], projectStore.groups)
})
</script>

<template>
    <div
        class="shrink-0 border-b border-line bg-surface px-5 pt-3.5"
        :class="!tabs?.length && 'pb-3.5'"
        data-testid="detail-header"
    >
        <div class="flex items-start gap-3">
            <div class="min-w-0 flex-1">
                <div
                    v-if="apiName && apiName !== title"
                    class="group flex items-center gap-1 font-mono text-[11.5px] text-faint"
                >
                    <span class="truncate" data-testid="api-name">{{ apiName }}</span>
                    <CopyButton :value="apiName" what="API name" />
                </div>
                <div v-else-if="context" class="truncate font-mono text-[11.5px] text-faint">{{ context }}</div>
                <h1 class="group mt-0.5 flex min-w-0 items-center gap-1.5 text-[19px] font-semibold tracking-tight">
                    <span class="truncate">{{ title }}</span>
                    <CopyButton :value="title" what="name" />
                </h1>
                <div class="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <slot name="badges" />
                    <button
                        v-if="gitStatus"
                        type="button"
                        class="inline-flex items-center gap-1 rounded-full border border-line px-2 text-xs leading-5 text-warn hover:bg-hover"
                        :title="gitStatus === 'U' ? 'New file, not committed yet' : 'Differs from the last commit'"
                        data-testid="uncommitted"
                        @click.stop="ui.gitOpen = true"
                    >
                        <span class="size-1.5 rounded-full bg-warn" /> uncommitted
                    </button>
                </div>
            </div>
            <div class="flex shrink-0 items-center gap-1.5">
                <slot name="actions" />
                <AppButton
                    v-if="editorPath && projectStore.project?.editorAvailable"
                    variant="primary"
                    size="sm"
                    aria-keyshortcuts="E"
                    title="Open in VS Code (E)"
                    @click="ui.openInEditor(artifactProjectPath(editorPath))"
                >
                    <SquareCode :size="13" /> Open in VS Code
                </AppButton>
                <ArtifactMenu v-if="actions?.length" :actions="actions" />
            </div>
        </div>
        <div v-if="tabs?.length" class="mt-2.5 flex gap-0.5" role="tablist">
            <button
                v-for="item in tabs"
                :key="item.id"
                type="button"
                role="tab"
                :aria-selected="tab === item.id"
                class="-mb-px border-b-2 px-2.5 py-2 transition-colors"
                :class="
                    tab === item.id
                        ? 'border-accent font-semibold text-fg'
                        : 'border-transparent text-muted hover:text-fg'
                "
                @click="tab = item.id"
            >
                {{ item.label
                }}<span v-if="item.count !== undefined" class="ml-1 font-mono text-[11px] text-faint">{{
                    item.count
                }}</span>
            </button>
        </div>
    </div>
</template>
