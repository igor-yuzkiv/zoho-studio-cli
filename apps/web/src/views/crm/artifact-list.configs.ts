import { actionFunctionRelation, actionRulesRelation, type Relation } from '@web/utils/crm-relations'

import type { ArtifactListConfig } from './ArtifactListView.vue'

/** The folder right below the group, such as the action type or the resource source. */
function sectionFromFolder({ path }: { path: string }): string {
    return path.split('/')[2] ?? ''
}

export const artifactListConfigs: Record<string, ArtifactListConfig> = {
    'workflow-actions': {
        groupId: 'workflow-actions',
        relativePath: 'zoho-crm/workflow-actions',
        metadataSuffix: '.json',
        sectionOf: sectionFromFolder,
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
