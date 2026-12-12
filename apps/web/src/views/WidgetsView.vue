<script setup lang="ts">
import type { WidgetCall, WidgetSession, WidgetSummary } from '@cli/commands/browser/browser.types'
import { AppWindow, Copy, Eraser, FolderOpen, Play, SquareCode } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import { api } from '@web/api/api.client'
import AppBadge from '@web/components/AppBadge.vue'
import AppButton from '@web/components/AppButton.vue'
import DetailHeader from '@web/components/DetailHeader.vue'
import EmptyState from '@web/components/EmptyState.vue'
import ExplorerItem from '@web/components/ExplorerItem.vue'
import JsonViewer from '@web/components/JsonViewer.vue'
import ListDetailLayout from '@web/components/ListDetailLayout.vue'
import { useListSelection } from '@web/composables/useListSelection'
import { useOpenArtifactName } from '@web/composables/useOpenArtifactName'
import { useProjectStore } from '@web/stores/project.store'
import { useUiStore } from '@web/stores/ui.store'
import { matchesFilter } from '@web/utils/bundle.utils'

// Must match widgetHarnessMessageSource and widgetHarnessControlSource in @zoho-studio/zoho-crm/widget.
const harnessMessageSource = 'zoho-studio-widget-harness'
const harnessControlSource = 'zoho-studio-widget-control'
const eventNames = ['Notify', 'NotifyAndWait', 'ContextUpdate', 'DialerActive', 'Dial', 'PageLoad']

type WidgetTab = 'emulator' | 'scenarios' | 'manifest'

const ui = useUiStore()
const projectStore = useProjectStore()

/** Where the widget's description lives in the project, the folder its code is described from. */
function widgetFolder(widget: WidgetSummary): string {
    return `src/zoho-crm/widgets/${widget.name}`
}
const widgets = ref<WidgetSummary[] | null>(null)
const loadError = ref<string | null>(null)
const filter = ref('')
const allWidgets = computed(() => widgets.value ?? [])
const visibleWidgets = computed(() =>
    allWidgets.value.filter((widget) => matchesFilter(filter.value, widget.name, widget.location, widget.url))
)
const { selected, selectedKey, select, tab, tabs } = useListSelection<WidgetSummary, WidgetTab>(
    allWidgets,
    (widget) => widget.name,
    (widget) => [
        { id: 'emulator', label: 'Emulator' },
        { id: 'scenarios', label: 'Scenarios', count: widget?.scenarios.length ?? 0 },
        { id: 'manifest', label: 'Manifest' },
    ]
)
useOpenArtifactName(() => selected.value?.name)
const scenario = ref('')
const session = ref<WidgetSession | null>(null)
const status = ref<{ kind: 'ready' | 'error'; message: string } | null>(null)
const calls = ref<WidgetCall[]>([])
const expandedCall = ref<number | null>(null)
const eventName = ref(eventNames[0])
const eventData = ref('{}')
const eventError = ref<string | null>(null)
const harness = ref<HTMLIFrameElement | null>(null)

// Another widget starts from its own default scenario and is not open until asked.
watch(
    selected,
    (widget) => {
        scenario.value = widget?.defaultScenario ?? widget?.scenarios[0] ?? ''
        session.value = null
        calls.value = []
        status.value = null
    },
    { immediate: true }
)

function clearCalls() {
    calls.value = []
    expandedCall.value = null
}

async function open(withScenario = scenario.value) {
    if (!selected.value) return

    scenario.value = withScenario
    tab.value = 'emulator'
    clearCalls()
    status.value = null
    try {
        session.value = await api.openWidgetSession({
            widget: selected.value.name,
            scenario: withScenario || undefined,
        })
    } catch (error) {
        status.value = { kind: 'error', message: error instanceof Error ? error.message : String(error) }
    }
}

function onHarnessMessage(event: MessageEvent) {
    const message = event.data

    if (!session.value || event.origin !== session.value.origin || message?.source !== harnessMessageSource) return
    if (message.sessionId !== session.value.id) return

    if (message.type === 'call') calls.value.push(message.payload as WidgetCall)
    if (message.type === 'ready') status.value = { kind: 'ready', message: 'Widget registered with the SDK' }
    if (message.type === 'error') status.value = { kind: 'error', message: message.payload.message }
}

function sendEvent() {
    eventError.value = null

    try {
        const data = JSON.parse(eventData.value || '{}')
        harness.value?.contentWindow?.postMessage(
            { source: harnessControlSource, type: 'event', name: eventName.value, data },
            session.value!.origin
        )
    } catch {
        eventError.value = 'Event data must be JSON.'
    }
}

onMounted(async () => {
    window.addEventListener('message', onHarnessMessage)

    try {
        widgets.value = await api.getWidgets()
    } catch (error) {
        loadError.value = error instanceof Error ? error.message : String(error)
    }
})

onBeforeUnmount(() => window.removeEventListener('message', onHarnessMessage))
</script>

<template>
    <EmptyState v-if="loadError" title="Widgets could not be read" :message="loadError" />
    <EmptyState
        v-else-if="widgets && widgets.length === 0"
        title="No widgets yet"
        message="Describe one in src/zoho-crm/widgets/<name>/widget.json, or run: zoho-studio z-crm:widgets:make --name=<name> --url=<address>"
    />
    <ListDetailLayout
        v-else
        v-model:filter="filter"
        width-key="widgets"
        filter-placeholder="Filter widgets"
        noun="widgets"
        :item-count="visibleWidgets.length"
        :total-count="allWidgets.length"
        :loading="widgets === null"
    >
        <template #list>
            <ExplorerItem
                v-for="widget in visibleWidgets"
                :key="widget.name"
                :label="widget.name"
                :icon="AppWindow"
                :meta="widget.location ?? undefined"
                :indent="-1"
                :active="widget.name === selectedKey"
                @click="select(widget)"
            />
        </template>
        <template #detail>
            <template v-if="selected">
                <DetailHeader
                    v-model:tab="tab"
                    :title="selected.name"
                    :context="selected.url"
                    :tabs="tabs"
                    :actions="[
                        ...(projectStore.project?.editorAvailable
                            ? [
                                  {
                                      label: 'Open in VS Code',
                                      icon: SquareCode,
                                      run: () => ui.openInEditor(widgetFolder(selected!)),
                                  },
                              ]
                            : []),
                        {
                            label: 'Reveal folder',
                            icon: FolderOpen,
                            run: () => ui.openInEditor(widgetFolder(selected!), 'folder'),
                        },
                        { label: 'Copy address', icon: Copy, run: () => ui.copyText(selected!.url, 'address') },
                        { label: 'Copy name', icon: Copy, run: () => ui.copyText(selected!.name, 'name') },
                    ]"
                >
                    <template #badges>
                        <AppBadge v-if="selected.location">{{ selected.location }}</AppBadge>
                        <AppBadge :tone="session ? 'ok' : 'neutral'">{{ session ? 'open' : 'not open' }}</AppBadge>
                    </template>
                    <template #actions>
                        <label class="flex items-center gap-1.5 text-xs text-muted">
                            Scenario
                            <select
                                v-model="scenario"
                                class="h-7 rounded-md border border-line bg-surface px-1.5 text-[13px]"
                            >
                                <option value="">none (defaults only)</option>
                                <option v-for="name in selected.scenarios" :key="name" :value="name">{{ name }}</option>
                            </select>
                        </label>
                        <AppButton v-if="session" variant="primary" size="sm" @click="open()">
                            <Play :size="13" /> Reopen
                        </AppButton>
                    </template>
                </DetailHeader>

                <div v-if="tab === 'emulator'" class="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_20rem]">
                    <section class="flex min-h-0 flex-col">
                        <div
                            v-if="status"
                            class="border-b border-line px-4 py-1.5 text-xs"
                            :class="status.kind === 'error' ? 'bg-err-soft text-err' : 'text-muted'"
                            role="status"
                        >
                            {{ status.message }}
                        </div>
                        <iframe
                            v-if="session"
                            :key="session.id"
                            ref="harness"
                            :src="session.url"
                            class="min-h-0 w-full flex-1 border-0 bg-surface"
                            :title="`${selected.name} widget`"
                        />
                        <div
                            v-else
                            class="m-4 grid flex-1 place-items-center rounded-[10px] border border-dashed border-line bg-surface p-6 text-center"
                            data-testid="widget-stage"
                        >
                            <div class="max-w-md">
                                <b class="font-semibold">The widget is not open</b>
                                <p class="mt-1.5 text-muted">
                                    Start its dev server at <span class="font-mono text-xs">{{ selected.url }}</span
                                    >, then open it here. Zoho Studio plays Zoho CRM around it and answers SDK calls
                                    from the scenario, pulled metadata and fixtures.
                                </p>
                                <AppButton variant="primary" class="mt-3" @click="open()"
                                    ><Play :size="13" /> Open widget</AppButton
                                >
                            </div>
                        </div>
                    </section>

                    <aside class="flex min-h-0 flex-col border-l border-line bg-surface" aria-label="SDK calls">
                        <div
                            class="flex items-center border-b border-line px-3 py-2 text-xs font-semibold tracking-wider text-faint uppercase"
                        >
                            SDK calls · {{ calls.length }}
                            <button
                                type="button"
                                class="ml-auto inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-normal normal-case hover:bg-hover hover:text-fg disabled:opacity-40"
                                :disabled="calls.length === 0"
                                @click="clearCalls"
                            >
                                <Eraser :size="12" /> Clear
                            </button>
                        </div>
                        <ol class="min-h-0 flex-1 overflow-y-auto font-mono text-xs">
                            <li v-for="(call, index) in calls" :key="index" class="border-b border-line">
                                <button
                                    type="button"
                                    class="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-hover"
                                    :aria-expanded="expandedCall === index"
                                    @click="expandedCall = expandedCall === index ? null : index"
                                >
                                    <span
                                        class="size-1.5 shrink-0 rounded-full"
                                        :class="call.ok ? 'bg-ok' : 'bg-err'"
                                    />
                                    <span class="truncate">{{ call.method }}</span>
                                    <span class="ml-auto shrink-0 opacity-60">{{ call.at.slice(11, 19) }}</span>
                                </button>
                                <pre
                                    v-if="expandedCall === index"
                                    class="max-h-80 overflow-auto bg-hover px-3 py-2 whitespace-pre-wrap"
                                    >{{
                                        JSON.stringify(
                                            {
                                                args: call.args,
                                                [call.ok ? 'response' : 'error']: call.ok ? call.response : call.error,
                                            },
                                            null,
                                            2
                                        )
                                    }}</pre>
                            </li>
                            <li v-if="calls.length === 0" class="px-3 py-3 font-sans text-muted">
                                {{ session ? 'No calls yet.' : 'Calls show here once the widget is open.' }}
                            </li>
                        </ol>
                        <form
                            v-if="session"
                            class="flex flex-col gap-1.5 border-t border-line p-3"
                            @submit.prevent="sendEvent"
                        >
                            <div class="text-xs font-semibold tracking-wider text-faint uppercase">Send an event</div>
                            <select
                                v-model="eventName"
                                class="h-7 rounded-md border border-line bg-surface px-1.5 text-[13px]"
                            >
                                <option v-for="name in eventNames" :key="name" :value="name">{{ name }}</option>
                            </select>
                            <textarea
                                v-model="eventData"
                                rows="3"
                                class="rounded-md border border-line bg-surface p-1.5 font-mono text-xs"
                                aria-label="Event data (JSON)"
                            />
                            <p v-if="eventError" class="text-xs text-err">{{ eventError }}</p>
                            <AppButton size="sm" @click="sendEvent">Send</AppButton>
                        </form>
                    </aside>
                </div>

                <div v-else-if="tab === 'scenarios'" class="px-5 py-4">
                    <p v-if="selected.scenarios.length === 0" class="text-muted">
                        No scenarios yet. A scenario in the widget's testing folder sets what PageLoad carries and how
                        SDK calls answer.
                    </p>
                    <ul v-else class="divide-y divide-line rounded-[10px] border border-line bg-surface">
                        <li v-for="name in selected.scenarios" :key="name" class="flex items-center gap-2 px-4 py-2">
                            <span class="font-mono text-[13px]">{{ name }}</span>
                            <AppBadge v-if="name === selected.defaultScenario">default</AppBadge>
                            <AppButton size="sm" class="ml-auto" @click="open(name)"
                                ><Play :size="12" /> Open with it</AppButton
                            >
                        </li>
                    </ul>
                </div>

                <div v-else class="px-5 py-4">
                    <JsonViewer :value="selected" flush />
                </div>
            </template>
        </template>
    </ListDetailLayout>
</template>
