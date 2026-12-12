import { AppWindow, Archive, GitBranch, Blocks, BookOpen, Box, FileCode, House, LayoutTemplate, ListChecks, SquareFunction, UserCog, Webhook, Workflow, Zap } from '@lucide/vue'
import type { Component } from 'vue'

export const overviewIcon = House

export const widgetsIcon = AppWindow
export const docsIcon = BookOpen

const groupIcons: Record<string, Component> = {
    functions: SquareFunction,
    modules: Box,
    fields: Blocks,
    workflows: Workflow,
    'workflow-actions': Zap,
    blueprints: GitBranch,
    webhooks: Webhook,
    'global-picklists': ListChecks,
    profiles: UserCog,
    'client-scripts': FileCode,
    'static-resources': Archive,
    widgets: LayoutTemplate,
}

export function groupIcon(groupId: string): Component {
    return groupIcons[groupId] ?? Blocks
}
