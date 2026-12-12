import type { TrackedArtifactGroup } from '@zoho-studio/core'

/** Every CRM artifact sits under this folder inside `data/`, so another product's area can sit next to it. */
export const zohoCrmDirName = 'zoho-crm'

export const functionsDirName = 'functions'
export const modulesDirName = 'modules'
export const workflowsDirName = 'workflows'
export const blueprintsDirName = 'blueprints'
export const workflowActionsDirName = 'workflow-actions'
export const fieldsDirName = 'fields'
export const webhooksDirName = 'webhooks'
export const globalPicklistsDirName = 'global-picklists'
export const profilesDirName = 'profiles'
export const layoutsDirName = 'layouts'
/** CRM widgets: developed in `src/`, their test results in `logs/`, and, once pulled, their metadata in `data/`. */
export const crmWidgetsDirName = 'widgets'

/** Deluge sources are saved under this extension; map the editor to it rather than it to the editor. */
export const functionCodeExtension = 'deluge'
export const clientScriptsDirName = 'client-scripts'

/** Client script pages that belong to no module, such as `commands`, are grouped under this folder. */
export const clientScriptsWithoutModuleDirName = '_no-module'
export const staticResourcesDirName = 'static-resources'

/** The only runtime `z-crm:functions:make` scaffolds for. */
export const delugeRuntime = 'Deluge 1.0'

/**
 * The return types Zoho accepts per category of a Deluge function; the first is the default.
 * Zoho rejects a declaration whose return type does not match its category.
 */
export const delugeReturnTypesByCategory = {
    Button: ['string'],
    Automation: ['void', 'string'],
    Schedule: ['void'],
    'Related List': ['string'],
    Standalone: ['string'],
    Signals: ['void'],
    'Validation Rule': ['map'],
} as const satisfies Record<string, readonly string[]>

export type DelugeFunctionCategory = keyof typeof delugeReturnTypesByCategory

export const delugeFunctionCategories = Object.keys(delugeReturnTypesByCategory) as DelugeFunctionCategory[]

export const functionDeployFileSuffix = 'deploy.json'

export type CrmArtifactGroup = TrackedArtifactGroup & {
    /** The CLI command that pulls this group, without the binary name. */
    command: string
}

function crmArtifactGroup(
    id: string,
    label: string,
    command: string,
    dirName: string,
    artifactPattern: string,
    artifactOwnsFolder = false
): CrmArtifactGroup {
    return { id, label, command, relativePath: `${zohoCrmDirName}/${dirName}`, artifactPattern, artifactOwnsFolder }
}

/**
 * Every group of pulled CRM artifacts, in the order the browser shows them: where its files sit in
 * `data/` and which file stands for one artifact. Pulls diff these files to record what changed.
 */
export const crmArtifactGroups = {
    functions: crmArtifactGroup(
        'functions',
        'Functions',
        'z-crm:functions:pull',
        functionsDirName,
        '*/*.metadata.json',
        true
    ),
    modules: crmArtifactGroup('modules', 'Modules', 'z-crm:modules:pull', modulesDirName, '*/*.metadata.json'),
    fields: crmArtifactGroup('fields', 'Fields', 'z-crm:fields:pull', modulesDirName, `*/${fieldsDirName}/*.json`),
    layouts: crmArtifactGroup('layouts', 'Layouts', 'z-crm:layouts:pull', modulesDirName, `*/${layoutsDirName}/*.json`),
    workflows: crmArtifactGroup('workflows', 'Workflow rules', 'z-crm:workflows:pull', workflowsDirName, '**/*.json'),
    workflowActions: crmArtifactGroup(
        'workflow-actions',
        'Workflow actions',
        'z-crm:workflow-actions:pull',
        workflowActionsDirName,
        '**/*.json'
    ),
    blueprints: crmArtifactGroup('blueprints', 'Blueprints', 'z-crm:blueprints:pull', blueprintsDirName, '*.json'),
    webhooks: crmArtifactGroup('webhooks', 'Webhooks', 'z-crm:webhooks:pull', webhooksDirName, '**/*.json'),
    globalPicklists: crmArtifactGroup(
        'global-picklists',
        'Global picklists',
        'z-crm:global-picklists:pull',
        globalPicklistsDirName,
        '**/*.json'
    ),
    profiles: crmArtifactGroup('profiles', 'Profiles', 'z-crm:profiles:pull', profilesDirName, '**/*.json'),
    clientScripts: crmArtifactGroup(
        'client-scripts',
        'Client scripts',
        'z-crm:client-scripts:pull',
        clientScriptsDirName,
        '**/*.js',
        true
    ),
    staticResources: crmArtifactGroup(
        'static-resources',
        'Static resources',
        'z-crm:static-resources:pull',
        staticResourcesDirName,
        '**/*.metadata.json',
        true
    ),
    widgets: crmArtifactGroup('widgets', 'Widgets', 'z-crm:widgets:pull', crmWidgetsDirName, '*.json'),
} satisfies Record<string, CrmArtifactGroup>
