<script setup lang="ts">
import { ChevronDown, ChevronRight } from '@lucide/vue'
import type { Component } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'

export type SidebarChild = { label: string; to: RouteLocationRaw; active: boolean; count?: string; notPulled?: boolean }

const props = defineProps<{
    label: string
    icon: Component
    to: RouteLocationRaw
    active: boolean
    collapsed: boolean
    count?: string
    notPulled?: boolean
    children?: SidebarChild[]
    /** Shown above the label in the collapsed tooltip, e.g. the area. */
    section?: string
}>()
const open = defineModel<boolean>('open', { default: false })

const hasChildren = () => (props.children?.length ?? 0) > 0
</script>

<template>
    <div class="group/item relative">
        <RouterLink
            :to="to"
            class="nav-link"
            :class="[
                collapsed ? 'size-9 justify-center' : 'w-full px-2',
                active && !(hasChildren() && open && !collapsed) && 'nav-link-active',
            ]"
            :aria-label="collapsed ? label : undefined"
            :aria-current="active ? 'page' : undefined"
            @click="hasChildren() && (open = true)"
        >
            <component :is="icon" :size="16" class="shrink-0" />
            <template v-if="!collapsed">
                <span class="truncate">{{ label }}</span>
                <span v-if="notPulled && !hasChildren()" class="not-pulled ml-auto">not pulled</span>
                <span v-else-if="count && !hasChildren()" class="ml-auto font-mono text-[11px] text-faint">{{
                    count
                }}</span>
            </template>
            <span v-else-if="notPulled" class="absolute top-1 right-1 size-1.5 rounded-full bg-warn" />
        </RouterLink>
        <!-- A sibling of the link, not inside it: it expands the item without navigating. -->
        <button
            v-if="hasChildren() && !collapsed"
            type="button"
            class="absolute top-2 right-1.5 grid size-5 place-items-center rounded text-faint hover:bg-hover hover:text-fg"
            :aria-label="open ? `Collapse ${label}` : `Expand ${label}`"
            :aria-expanded="open"
            @click="open = !open"
        >
            <component :is="open ? ChevronDown : ChevronRight" :size="14" />
        </button>

        <div v-if="hasChildren() && open && !collapsed" class="mt-0.5 flex flex-col gap-0.5">
            <RouterLink
                v-for="child in children"
                :key="child.label"
                :to="child.to"
                class="nav-link h-[26px] w-full pr-2 pl-[33px] text-[12.5px]"
                :class="child.active && 'nav-link-selected'"
                :aria-current="child.active ? 'page' : undefined"
            >
                <span class="truncate">{{ child.label }}</span>
                <span v-if="child.notPulled" class="not-pulled ml-auto">not pulled</span>
                <span v-else-if="child.count" class="ml-auto font-mono text-[11px] opacity-70">{{ child.count }}</span>
            </RouterLink>
        </div>

        <!-- Collapsed, the menu shows icons only: hovering one shows its name, and its sub-items when it has them. -->
        <div
            v-if="collapsed"
            class="flyout pointer-events-none invisible absolute top-0 left-full z-50 pl-2 opacity-0 transition-opacity group-hover/item:pointer-events-auto group-hover/item:visible group-hover/item:opacity-100 group-focus-within/item:pointer-events-auto group-focus-within/item:visible group-focus-within/item:opacity-100"
        >
            <div class="min-w-44 rounded-lg border border-line bg-surface p-1 shadow-xl">
                <div class="px-2 py-1 text-xs whitespace-nowrap">
                    <span v-if="section" class="text-faint">{{ section }} · </span>
                    <b class="font-medium">{{ label }}</b>
                    <span v-if="notPulled" class="not-pulled ml-2">not pulled</span>
                    <span v-else-if="count && !hasChildren()" class="ml-2 font-mono text-[11px] text-faint">{{
                        count
                    }}</span>
                </div>
                <RouterLink
                    v-for="child in children"
                    :key="child.label"
                    :to="child.to"
                    class="nav-link h-7 w-full px-2 text-[12.5px]"
                    :class="child.active && 'nav-link-selected'"
                >
                    <span class="truncate">{{ child.label }}</span>
                    <span v-if="child.count" class="ml-auto font-mono text-[11px] opacity-70">{{ child.count }}</span>
                </RouterLink>
            </div>
        </div>
    </div>
</template>
