import { api } from '@web/api/api.client'
import { useUiStore } from '@web/stores/ui.store'
import { formatDate } from '@web/utils/bundle.utils'
import { formatTimeAgo } from '@web/utils/time.utils'
import { actionFunctionRelation, actionRulesRelation, type Relation } from '@web/utils/crm-relations'

import type { ArtifactListConfig } from './ArtifactListView.vue'

/** The folder right below the group, such as the action type or the resource source. */
function sectionFromFolder({ path }: { path: string }): string {
    return path.split('/')[2] ?? ''
}

/** The fields of a pulled widget (`GET /crm/v7/settings/widgets`) the screen reads. */
type WidgetRecord = Record<string, unknown>

const widgetTypeLabels: Record<string, string> = {
    webtab: 'Web tab',
    related_list: 'Related list',
    custom_button: 'Custom button',
    settings_widget: 'Settings',
    setup_page: 'Setup page',
    telephony: 'Telephony',
}

function widgetTypeLabel(widget: WidgetRecord): string {
    const type = typeof widget.type === 'string' ? widget.type : ''

    return widgetTypeLabels[type] ?? type.replace(/_/g, ' ').replace(/^./, (first) => first.toUpperCase())
}

const isExtensionWidget = (widget: WidgetRecord) => widget.source === 'extension'
const isHostedByZoho = (widget: WidgetRecord) => widget.hosting === 'Internal'
const widgetVersion = (widget: WidgetRecord) =>
    typeof widget.version === 'number' || typeof widget.version === 'string' ? String(widget.version) : null

/** `zoho · v4`, `external`, `extension · zoho`: where the widget runs, and whether an extension brought it. */
function widgetHostingHint(widget: WidgetRecord): string {
    const version = widgetVersion(widget)
    const zoho = version ? `zoho · v${version}` : 'zoho'

    if (isExtensionWidget(widget)) {
        return isHostedByZoho(widget) ? 'extension · zoho' : 'extension'
    }

    return isHostedByZoho(widget) ? zoho : 'external'
}

/** The browser saves the package; nothing is written to the project. Zoho's refusal is shown instead. */
async function downloadWidgetBuild(path: string, fileName: string): Promise<void> {
    const ui = useUiStore()

    try {
        const url = URL.createObjectURL(await api.getCrmWidgetBuild(path))
        const link = Object.assign(document.createElement('a'), { href: url, download: fileName })
        document.body.append(link)
        link.click()
        link.remove()
        // Firefox and Safari may still be reading the blob right after the click.
        setTimeout(() => URL.revokeObjectURL(url), 1_000)
        ui.toast(`Downloading ${fileName}`)
    } catch (error) {
        ui.toast(error instanceof Error ? error.message : String(error))
    }
}

export const artifactListConfigs: Record<string, ArtifactListConfig> = {
    'workflow-actions': {
        groupId: 'workflow-actions',
        relativePath: 'zoho-crm/workflow-actions',
        metadataSuffix: '.json',
        sectionOf: sectionFromFolder,
        // Zoho addresses an action by type and id; the type's folder is the type with dashes.
        pullOptionsOf: (entry) => ({ type: sectionFromFolder(entry).replace(/-/g, '_') }),
        relatedPaths: ['zoho-crm/workflows', 'zoho-crm/functions'],
        relationsOf: (entry, related) =>
            [
                actionRulesRelation(entry, related['zoho-crm/workflows'] ?? null),
                actionFunctionRelation(entry.value, related['zoho-crm/functions'] ?? null),
            ].filter((relation): relation is Relation => relation !== null),
    },
    blueprints: {
        groupId: 'blueprints',
        relativePath: 'zoho-crm/blueprints',
        metadataSuffix: '.json',
        sectionOf: ({ value }) => {
            const module = value.module as { api_name?: unknown } | undefined

            return typeof module?.api_name === 'string' ? module.api_name : ''
        },
        metaOf: ({ value }) => (typeof value.status === 'string' ? value.status : undefined),
    },
    webhooks: {
        groupId: 'webhooks',
        relativePath: 'zoho-crm/webhooks',
        metadataSuffix: '.json',
    },
    'global-picklists': {
        groupId: 'global-picklists',
        relativePath: 'zoho-crm/global-picklists',
        metadataSuffix: '.json',
    },
    profiles: {
        groupId: 'profiles',
        relativePath: 'zoho-crm/profiles',
        metadataSuffix: '.json',
    },
    'client-scripts': {
        groupId: 'client-scripts',
        relativePath: 'zoho-crm/client-scripts',
        metadataSuffix: '.metadata.json',
        // page.metadata.json describes the page the scripts run on, not a script.
        isArtifact: ({ fileName }) => fileName !== 'page.metadata.json',
        sourcePathOf: ({ path }) => path.replace(/\.metadata\.json$/, '.js'),
        sourceLanguage: 'javascript',
        sectionOf: sectionFromFolder,
        // The page folder is `<definition>.<layout>`, e.g. `module_create.Standard__s`.
        metaOf: ({ path }) =>
            path
                .split('/')[3]
                ?.split('.')[0]
                ?.replace(/^module_/, ''),
    },
    widgets: {
        groupId: 'widgets',
        relativePath: 'zoho-crm/widgets',
        metadataSuffix: '.json',
        sectionOf: ({ value }) => widgetTypeLabel(value),
        metaOf: ({ value }) => widgetHostingHint(value),
        filters: [
            { label: 'All', matches: () => true },
            { label: 'Organization', matches: ({ value }) => !isExtensionWidget(value) },
            { label: 'Extensions', matches: ({ value }) => isExtensionWidget(value) },
        ],
        badgesOf: ({ value }) => [
            widgetTypeLabel(value),
            isHostedByZoho(value)
                ? `Hosted by Zoho${widgetVersion(value) ? ` · v${widgetVersion(value)}` : ''}`
                : 'External',
            ...(value.active === true ? ['active'] : value.active === false ? ['inactive'] : []),
            isExtensionWidget(value) ? 'extension' : 'organization',
        ],
        headerActionOf: ({ value, path, fileName }) =>
            isHostedByZoho(value)
                ? {
                      label: 'Download build',
                      run: () => downloadWidgetBuild(path, fileName.replace(/\.json$/, '.zip')),
                  }
                : null,
        factsOf: ({ value }, { pulledAt }) => [
            { label: 'Source', value: isExtensionWidget(value) ? 'Extension' : 'Organization' },
            { label: 'Type', value: widgetTypeLabel(value) },
            {
                label: 'Hosted by',
                value: isHostedByZoho(value)
                    ? `Zoho${widgetVersion(value) ? ` · version ${widgetVersion(value)}` : ''}`
                    : 'External',
            },
            {
                label: 'Mobile',
                value:
                    value.mobile_compatible === true
                        ? 'compatible'
                        : value.mobile_compatible === false
                          ? 'not compatible'
                          : null,
            },
            { label: 'Created', value: typeof value.created_time === 'string' ? formatDate(value.created_time) : null },
            { label: 'Pulled', value: pulledAt ? formatTimeAgo(pulledAt) : null },
            { label: 'ID', value: typeof value.widgets_id === 'string' ? value.widgets_id : null, mono: true },
        ],
    },
    'static-resources': {
        groupId: 'static-resources',
        relativePath: 'zoho-crm/static-resources',
        metadataSuffix: '.metadata.json',
        sourcePathOf: ({ directory, value }) => {
            const fileName = typeof value.file_name === 'string' ? value.file_name : null

            // Compressed bundles are binary; only readable text is offered as source.
            return fileName && /\.(js|mjs|css|html|json|txt|svg|md)$/.test(fileName) ? `${directory}/${fileName}` : null
        },
        sectionOf: sectionFromFolder,
    },
}
