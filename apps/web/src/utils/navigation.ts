import type { AreaId } from '@cli/commands/browser/browser.types'
import { AppWindow, BookOpen, History, House, ScrollText } from '@lucide/vue'
import type { Component } from 'vue'
import type { RouteLocationNormalizedLoaded, RouteLocationRaw } from 'vue-router'

import { groupIcon } from './group-icons'

/** A sidebar entry: one artifact group, or a parent whose sub-items are sibling groups that only make sense together. */
export type NavItem = {
    id: string
    label: string
    icon: Component
    /** The group the item opens; a parent opens its first sub-item. */
    groupIds: string[]
    children?: { label: string; groupId: string }[]
}

export type NavSubgroup = { title: string; items: NavItem[] }

const groupItem = (groupId: string, label: string): NavItem => ({
    id: groupId,
    label,
    icon: groupIcon(groupId),
    groupIds: [groupId],
})

const parentItem = (id: string, label: string, children: { label: string; groupId: string }[]): NavItem => ({
    id,
    label,
    icon: groupIcon(children[0]!.groupId),
    groupIds: children.map(({ groupId }) => groupId),
    children,
})

/** design/README.md, "Sidebar": CRM artifacts grouped by what they are for. */
export const crmNavigation: NavSubgroup[] = [
    {
        title: 'Data model',
        items: [groupItem('modules', 'Modules'), groupItem('global-picklists', 'Global picklists')],
    },
    {
        title: 'Automation',
        items: [
            groupItem('functions', 'Functions'),
            parentItem('workflows', 'Workflows', [
                { label: 'Rules', groupId: 'workflows' },
                { label: 'Actions', groupId: 'workflow-actions' },
            ]),
            groupItem('blueprints', 'Blueprints'),
            groupItem('webhooks', 'Webhooks'),
        ],
    },
    {
        title: 'UI',
        items: [
            parentItem('client-scripts', 'Client scripts', [
                { label: 'Scripts', groupId: 'client-scripts' },
                { label: 'Static resources', groupId: 'static-resources' },
            ]),
            groupItem('widgets', 'Widgets'),
        ],
    },
    { title: 'Access', items: [groupItem('profiles', 'Profiles')] },
]

export const studioScreens = {
    'widgets-lab': { label: 'Widgets Lab', icon: AppWindow },
    docs: { label: 'API docs', icon: BookOpen },
    pulls: { label: 'Pull history', icon: History },
    logs: { label: 'Logs', icon: ScrollText },
} as const

export const homeIcon = House

/** Fields and layouts are browsed inside their module; Modules pulls all three. */
const pullGroupsByNavItem: Record<string, string[]> = {
    modules: ['modules', 'fields', 'layouts'],
}

export function findNavItem(groupId: string): NavItem | undefined {
    return crmNavigation.flatMap(({ items }) => items).find((item) => item.groupIds.includes(groupId))
}

/** Fields and layouts open inside their module; every other artifact opens on its own group's screen. */
export function artifactRoute(group: string, path: string): RouteLocationRaw {
    if (group === 'fields' || group === 'layouts') {
        return { name: 'group', params: { area: 'crm', group: 'modules' }, query: { module: path.split('/')[2] } }
    }

    return { name: 'group', params: { area: 'crm', group }, query: { path } }
}

export function groupRoute(area: AreaId, groupId: string): RouteLocationRaw {
    return { name: 'group', params: { area, group: groupId } }
}

/** The groups a screen's Pull covers: every sibling of a sub-item, or the module and its fields and layouts. */
export function pullGroupIdsOf(groupId: string): string[] {
    const item = findNavItem(groupId)

    return item ? (pullGroupsByNavItem[item.id] ?? item.groupIds) : [groupId]
}

export type Crumb = { label: string; to?: RouteLocationRaw }

export type ScreenDescription = {
    area: 'crm' | 'studio' | null
    crumbs: Crumb[]
    /** The artifact group the screen shows, when it shows one. */
    groupId: string | null
}

const areaCrumbs = { crm: 'Zoho CRM', studio: 'Studio' }

/** Breadcrumbs down to the open artifact; every screen gets a correct title. */
export function describeScreen(
    route: RouteLocationNormalizedLoaded,
    artifactName: string | null,
    serviceTitle: (name: string) => string
): ScreenDescription {
    if (route.name === 'group') {
        const groupId = String(route.params.group)
        const item = findNavItem(groupId)
        const child = item?.children?.find((candidate) => candidate.groupId === groupId)
        const crumbs: Crumb[] = [{ label: areaCrumbs.crm }]

        if (item) {
            crumbs.push({ label: item.label, to: groupRoute('crm', item.groupIds[0]!) })
        }

        if (child) {
            crumbs.push({ label: child.label, to: groupRoute('crm', groupId) })
        }

        if (artifactName) {
            crumbs.push({ label: artifactName })
        }

        return { area: 'crm', crumbs, groupId }
    }

    if (route.name === 'docs') {
        const service = typeof route.params.service === 'string' ? route.params.service : ''
        const crumbs: Crumb[] = [
            { label: areaCrumbs.studio },
            { label: studioScreens.docs.label, to: { name: 'docs' } },
        ]

        if (service) {
            crumbs.push({ label: serviceTitle(service) })
        }

        return { area: 'studio', crumbs, groupId: null }
    }

    if (route.name === 'widgets-lab' || route.name === 'pulls' || route.name === 'logs') {
        return {
            area: 'studio',
            crumbs: [{ label: areaCrumbs.studio }, { label: studioScreens[route.name].label }],
            groupId: null,
        }
    }

    return { area: null, crumbs: [{ label: 'Home' }], groupId: null }
}
