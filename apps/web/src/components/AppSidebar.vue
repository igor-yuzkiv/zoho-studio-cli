<script setup lang="ts">
import type { ArtifactGroupSummary } from '@cli/commands/browser/browser.types'
import { PanelLeftClose, PanelLeftOpen } from '@lucide/vue'
import { computed, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import { useProjectStore } from '@web/stores/project.store'
import { crmNavigation, groupRoute, homeIcon, studioScreens, type NavItem } from '@web/utils/navigation'
import { formatCount } from '@web/utils/time.utils'

import SidebarItem from './SidebarItem.vue'

const storageKey = 'zoho-studio:sidebar-expanded'

const route = useRoute()
const projectStore = useProjectStore()
// Expanded by default; only an explicit collapse is remembered.
const collapsed = ref(localStorage.getItem(storageKey) === 'false')
watch(collapsed, (value) => localStorage.setItem(storageKey, String(!value)))

const openItems = reactive<Record<string, boolean>>({})

const currentGroupId = computed(() => (route.name === 'group' ? String(route.params.group) : null))
const currentService = computed(() => (typeof route.params.service === 'string' ? route.params.service : null))

// The item of the open screen expands, so its sub-items show where you are.
watch(
    currentGroupId,
    (groupId) => {
        const item = crmNavigation
            .flatMap(({ items }) => items)
            .find((candidate) => candidate.groupIds.includes(groupId ?? ''))
        if (item?.children) openItems[item.id] = true
    },
    { immediate: true }
)
watch(
    () => route.name,
    (name) => name === 'docs' && (openItems.docs = true),
    { immediate: true }
)

const organization = computed(() => projectStore.project?.organization ?? null)
const projectTitle = computed(() =>
    String(organization.value?.company_name ?? projectStore.project?.name ?? 'Zoho Studio')
)
const projectSubtitle = computed(() =>
    [projectStore.project?.name, organization.value?.domain_name].filter(Boolean).join(' · ')
)

function summaryOf(groupId: string): ArtifactGroupSummary | undefined {
    return projectStore.findGroup('crm', groupId)
}

function countOf(groupId: string): string | undefined {
    const count = summaryOf(groupId)?.count
    return count === null || count === undefined ? undefined : formatCount(count)
}

/** Known and never pulled; a group the server has not listed yet shows nothing rather than a false warning. */
function isNotPulled(groupId: string): boolean {
    return summaryOf(groupId)?.count === null
}

function itemProps(item: NavItem) {
    return {
        label: item.label,
        icon: item.icon,
        to: groupRoute('crm', item.groupIds[0]!),
        active: item.groupIds.includes(currentGroupId.value ?? ''),
        count: item.children
            ? item.groupIds.map((groupId) => countOf(groupId) ?? '—').join(' · ')
            : countOf(item.groupIds[0]!),
        notPulled: !item.children && isNotPulled(item.groupIds[0]!),
        children: item.children?.map((child) => ({
            label: child.label,
            to: groupRoute('crm', child.groupId),
            active: currentGroupId.value === child.groupId,
            count: countOf(child.groupId),
            notPulled: isNotPulled(child.groupId),
        })),
        section: 'Zoho CRM',
    }
}

const builtServices = computed(() => projectStore.docsServices.filter((service) => service.built))
const docsChildren = computed(() =>
    builtServices.value.map((service) => ({
        label: service.title.replace(/^Zoho /, ''),
        to: { name: 'docs', params: { service: service.name } },
        active: currentService.value === service.name,
        count: formatCount(service.operationCount),
    }))
)
</script>

<template>
    <!-- Collapsed, the hover menus stick out of the bar, so it cannot clip its overflow. -->
    <aside
        class="flex min-h-0 flex-col gap-0.5 border-r border-line bg-surface p-2 transition-[width] duration-150"
        :class="collapsed ? 'w-[52px] items-center overflow-visible' : 'w-[232px] overflow-x-hidden overflow-y-auto'"
        aria-label="Navigation"
        data-testid="sidebar"
        :data-collapsed="collapsed"
    >
        <div
            class="mb-2 flex items-center gap-2 rounded-lg"
            :class="collapsed ? '' : 'border border-line p-1.5'"
            :title="collapsed ? projectTitle : undefined"
        >
            <span class="grid size-[26px] shrink-0 place-items-center rounded-md bg-accent font-bold text-on-accent">
                {{ projectTitle.charAt(0).toUpperCase() }}
            </span>
            <span v-if="!collapsed" class="min-w-0 leading-tight">
                <span class="block truncate font-semibold">{{ projectTitle }}</span>
                <span class="block truncate text-[11px] text-faint">{{ projectSubtitle }}</span>
            </span>
        </div>

        <SidebarItem
            label="Home"
            :icon="homeIcon"
            :to="{ name: 'home' }"
            :active="route.name === 'home'"
            :collapsed="collapsed"
        />

        <div class="sidebar-section" :class="collapsed && 'justify-center'">
            <span class="size-1.5 rounded-full bg-crm" :title="collapsed ? 'Zoho CRM' : undefined" />
            <span v-if="!collapsed">Zoho CRM</span>
        </div>
        <template v-for="subgroup in crmNavigation" :key="subgroup.title">
            <div v-if="!collapsed" class="px-2 pt-2 pb-0.5 text-[10.5px] text-faint">{{ subgroup.title }}</div>
            <SidebarItem
                v-for="item in subgroup.items"
                :key="item.id"
                v-bind="itemProps(item)"
                v-model:open="openItems[item.id]"
                :collapsed="collapsed"
            />
        </template>

        <div class="sidebar-section" :class="collapsed && 'justify-center'">
            <span class="size-1.5 rounded-full bg-studio" :title="collapsed ? 'Studio' : undefined" />
            <span v-if="!collapsed">Studio</span>
        </div>
        <SidebarItem
            :label="studioScreens['widgets-lab'].label"
            :icon="studioScreens['widgets-lab'].icon"
            :to="{ name: 'widgets-lab' }"
            :active="route.name === 'widgets-lab'"
            :count="projectStore.widgetCount === null ? undefined : String(projectStore.widgetCount)"
            :collapsed="collapsed"
            section="Studio"
        />
        <SidebarItem
            v-model:open="openItems.docs"
            :label="studioScreens.docs.label"
            :icon="studioScreens.docs.icon"
            :to="{ name: 'docs' }"
            :active="route.name === 'docs'"
            :collapsed="collapsed"
            :children="docsChildren"
            section="Studio"
        />
        <SidebarItem
            :label="studioScreens.pulls.label"
            :icon="studioScreens.pulls.icon"
            :to="{ name: 'pulls' }"
            :active="route.name === 'pulls'"
            :count="projectStore.runs.length ? String(projectStore.runs.length) : undefined"
            :collapsed="collapsed"
            section="Studio"
        />
        <SidebarItem
            :label="studioScreens.logs.label"
            :icon="studioScreens.logs.icon"
            :to="{ name: 'logs' }"
            :active="route.name === 'logs'"
            :collapsed="collapsed"
            section="Studio"
        />

        <div class="mt-auto w-full border-t border-line pt-1.5" :class="collapsed && 'flex justify-center'">
            <button
                type="button"
                class="nav-link"
                :class="collapsed ? 'size-9 justify-center' : 'w-full px-2'"
                :aria-label="collapsed ? 'Expand the menu' : 'Collapse the menu'"
                :aria-expanded="!collapsed"
                @click="collapsed = !collapsed"
            >
                <component :is="collapsed ? PanelLeftOpen : PanelLeftClose" :size="16" class="shrink-0" />
                <span v-if="!collapsed">Collapse</span>
            </button>
        </div>
    </aside>
</template>
