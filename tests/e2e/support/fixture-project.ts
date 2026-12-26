import { mkdir, utimes, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

import { defaultProjectSettings, resolveDailyLogFilePath } from '@zoho-studio/core'

/**
 * A project with fictional data in the shapes pulls write: every CRM group except profiles, which
 * stays never pulled so the screens show that state too, plus one widget.
 */
export const neverPulledGroup = 'profiles'
/** Pulled long enough ago that Home calls it stale. */
export const stalePulledFile = 'data/zoho-crm/webhooks/Notify billing.json'

const item = (name: string, path: string) => ({ name, path })

/** Two recorded pulls, newest last: functions changed seven artifacts, then static resources failed in part. */
const pullRecords = [
    {
        id: '2026-12-01T10-00-00-000Z-aaaa0001',
        source: 'cli',
        command: 'z-crm:functions:pull',
        groups: ['functions'],
        status: 'done',
        startedAt: '2026-12-01T10:00:00.000Z',
        finishedAt: '2026-12-01T10:00:05.000Z',
        changes: [
            {
                group: 'functions',
                label: 'Functions',
                added: [item('send_welcome', 'zoho-crm/functions/send_welcome/send_welcome.metadata.json')],
                changed: ['score_lead', 'sync_a', 'sync_b', 'sync_c', 'sync_d'].map((name) =>
                    item(name, `zoho-crm/functions/${name}/${name}.metadata.json`)
                ),
                removed: [item('old_helper', 'zoho-crm/functions/old_helper/old_helper.metadata.json')],
            },
        ],
    },
    {
        id: '2026-12-02T10-00-00-000Z-aaaa0002',
        source: 'cli',
        command: 'z-crm:static-resources:pull',
        groups: ['static-resources'],
        status: 'partial',
        startedAt: '2026-12-02T10:00:00.000Z',
        finishedAt: '2026-12-02T10:00:09.000Z',
        changes: [
            {
                group: 'static-resources',
                label: 'Static resources',
                status: 'partial',
                errors: [{ name: 'helpers (Upload)', message: 'Invalid URL' }],
                added: [],
                changed: [],
                removed: [],
            },
        ],
    },
]

const logLine = (level: number, command: string, msg: string, fields: Record<string, unknown> = {}) =>
    JSON.stringify({ level, time: Date.now(), pid: 1, hostname: 'fixture', command, msg, ...fields })

/** Two runs: the recorded static resources pull, and a deploy that failed. */
const logLines = [
    logLine(30, 'z-crm:static-resources:pull', 'Starting static resources pull', { runId: pullRecords[1]!.id }),
    logLine(40, 'z-crm:static-resources:pull', 'Static resources pull finished', { runId: pullRecords[1]!.id }),
    logLine(50, 'z-crm:functions:deploy', 'Command failed', { runId: 'deploy', err: { message: 'compile error' } }),
]

const module = (apiName: string, id: string) => ({ api_name: apiName, id })

const fields = [
    { api_name: 'Last_Name', field_label: 'Last Name', data_type: 'text', system_mandatory: true },
    { api_name: 'Email', field_label: 'Email', data_type: 'email' },
    {
        api_name: 'Lead_Status',
        field_label: 'Lead Status',
        data_type: 'picklist',
        pick_list_values: [{ display_value: 'New' }, { display_value: 'Contacted' }, { display_value: 'Qualified' }],
    },
    {
        api_name: 'Account_Ref',
        field_label: 'Account',
        data_type: 'lookup',
        custom_field: true,
        lookup: { module: { api_name: 'Accounts' } },
    },
    {
        api_name: 'Score_Total',
        field_label: 'Score total',
        data_type: 'formula',
        custom_field: true,
        formula: { return_type: 'double' },
    },
]

const layout = {
    id: '1000000000000000101',
    api_name: 'Standard',
    display_label: 'Standard',
    name: 'Standard',
    status: 'active',
    profiles: [{ name: 'Administrator' }],
    sections: [
        {
            id: '1000000000000000111',
            api_name: 'Lead Information',
            display_label: 'Lead Information',
            sequence_number: 1,
            column_count: 2,
            fields: fields.map((field, index) => ({
                ...field,
                sequence_number: index + 1,
                ...(field.formula ? { formula: { return_type: 'double', expression: 'Score_A + Score_B' } } : {}),
            })),
        },
    ],
}

const functionCode = `// Sends a welcome note to a new lead.
lead = zoho.crm.getRecordById("Leads", leadId);
email = lead.get("Email");
if (email != null) {
    sendmail [ from: zoho.adminuserid to: email subject: "Welcome" message: "Hello" ];
}
return "sent";
`

function workflowRule(name: string, moduleName: string, active: boolean, actions: { name: string; type: string }[]) {
    return {
        id: `1000000000000002${name.length}0${active ? 1 : 0}`,
        name,
        description: `Fictional rule ${name}.`,
        status: { active },
        module: module(moduleName, '1000000000000000049'),
        execute_when: { type: 'create_or_edit', details: {} },
        modified_time: '2026-11-20T10:00:00+00:00',
        conditions: [
            {
                id: '1000000000000003001',
                sequence_number: 1,
                criteria_details: {
                    criteria: { comparator: 'equal', field: { api_name: 'Lead_Status' }, value: 'New' },
                },
                instant_actions: {
                    actions: actions.map((action, index) => ({ id: `100000000000000400${index}`, ...action })),
                },
            },
        ],
    }
}

export const fixtureFiles: Record<string, unknown> = {
    '.zoho-studio/settings.json': defaultProjectSettings,
    '.zoho-studio/org.json': {
        id: '1000000000000000001',
        company_name: 'Acme Corp',
        domain_name: 'acme-dev',
        type: 'sandbox',
        time_zone: 'Europe/London',
        currency: 'US Dollar',
    },

    'data/zoho-crm/functions/send_welcome/send_welcome.metadata.json': {
        id: '1000000000000001001',
        name: 'send_welcome',
        api_name: 'send_welcome',
        display_name: 'Send welcome',
        category: 'automation',
        language: 'deluge',
        state: 'active',
        description: 'Sends a welcome note to a new lead.',
        modified_time: '2026-11-21T09:30:00+00:00',
        modified_by: { name: 'Sample User' },
        arguments: [{ name: 'leadId', type: 'string' }],
    },
    'data/zoho-crm/functions/send_welcome/send_welcome.deluge': functionCode,
    'data/zoho-crm/functions/score_lead/score_lead.metadata.json': {
        id: '1000000000000001002',
        name: 'score_lead',
        api_name: 'score_lead',
        category: 'button',
        language: 'deluge',
        state: 'inactive',
        modified_time: '2026-10-02T09:30:00+00:00',
        arguments: [],
    },
    'data/zoho-crm/functions/score_lead/score_lead.deluge': 'return 42;\n',

    'data/zoho-crm/modules/Leads/Leads.metadata.json': {
        api_name: 'Leads',
        module_name: 'Leads',
        plural_label: 'Leads',
        singular_label: 'Lead',
        generated_type: 'default',
        modified_time: '2026-11-01T08:00:00+00:00',
    },
    ...Object.fromEntries(fields.map((field) => [`data/zoho-crm/modules/Leads/fields/${field.api_name}.json`, field])),
    'data/zoho-crm/modules/Leads/layouts/Standard.json': layout,
    'data/zoho-crm/modules/Accounts/Accounts.metadata.json': {
        api_name: 'Accounts',
        module_name: 'Accounts',
        plural_label: 'Accounts',
        singular_label: 'Account',
        generated_type: 'default',
    },
    'data/zoho-crm/modules/Accounts/fields/Account_Name.json': {
        api_name: 'Account_Name',
        field_label: 'Account Name',
        data_type: 'text',
    },

    'data/zoho-crm/workflows/New lead welcome.json': workflowRule('New lead welcome', 'Leads', true, [
        { name: 'Mark contacted', type: 'field_updates' },
        { name: 'Welcome email', type: 'email_notifications' },
        { name: 'Run welcome', type: 'functions' },
    ]),
    'data/zoho-crm/workflows/Stale lead check.json': workflowRule('Stale lead check', 'Leads', false, []),

    'data/zoho-crm/workflow-actions/field-updates/Mark contacted.json': {
        id: '1000000000000004000',
        name: 'Mark contacted',
        module: module('Leads', '1000000000000000049'),
        field: { api_name: 'Lead_Status' },
        value: 'Contacted',
        modified_time: '2026-11-20T10:00:00+00:00',
    },
    'data/zoho-crm/workflow-actions/email-notifications/Welcome email.json': {
        id: '1000000000000004001',
        name: 'Welcome email',
        module: module('Leads', '1000000000000000049'),
        modified_time: '2026-11-20T10:00:00+00:00',
    },

    'data/zoho-crm/workflow-actions/functions/Run welcome.json': {
        id: '1000000000000004002',
        name: 'Run welcome',
        module: module('Leads', '1000000000000000049'),
        function: { api_name: 'send_welcome', id: '1000000000000001001' },
    },

    'data/zoho-crm/blueprints/Lead qualification.json': {
        id: '1000000000000005001',
        name: 'Lead qualification',
        status: 'active',
        module: module('Leads', '1000000000000000049'),
    },
    'data/zoho-crm/webhooks/Notify billing.json': {
        id: '1000000000000006001',
        name: 'Notify billing',
        url: 'https://example.com/hooks/billing',
        module: module('Accounts', '1000000000000000050'),
    },
    'data/zoho-crm/global-picklists/Industry.json': {
        id: '1000000000000007001',
        display_label: 'Industry',
        api_name: 'Industry',
        pick_list_values: [
            { display_value: 'Retail', actual_value: 'retail' },
            { display_value: 'Software', actual_value: 'software' },
        ],
    },

    'data/zoho-crm/client-scripts/Leads/module_create.Standard__s/page.metadata.json': { id: '1000000000000008000' },
    'data/zoho-crm/client-scripts/Leads/module_create.Standard__s/Validate email.1000000000000008001/Validate email.metadata.json':
        {
            id: '1000000000000008001',
            name: 'Validate email',
            state: 'active',
            description: 'Checks the email field before save.',
        },
    'data/zoho-crm/client-scripts/Leads/module_create.Standard__s/Validate email.1000000000000008001/Validate email.js':
        "const email = ZDK.Page.getField('Email').getValue();\nif (!email) {\n    ZDK.Client.showAlert('Email is required');\n}\n",
    'data/zoho-crm/static-resources/crm/helpers.1000000000000009001/helpers.metadata.json': {
        id: '1000000000000009001',
        name: 'helpers',
        file_name: 'helpers.js',
        type: 'js',
    },
    'data/zoho-crm/static-resources/crm/helpers.1000000000000009001/helpers.js':
        'export const isBlank = (value) => !value;\n',

    'data/zoho-crm/widgets/WorkDriveRelatedList.json': {
        widgets_id: '1000000000000010001',
        name: 'WorkDriveRelatedList',
        api_name: 'WorkDriveRelatedList',
        type: 'related_list',
        source: 'crm',
        hosting: 'Internal',
        version: 4,
        active: true,
        mobile_compatible: false,
        created_time: '2026-11-29T14:38:00+02:00',
    },
    'data/zoho-crm/widgets/Dialer.json': {
        widgets_id: '1000000000000010002',
        name: 'Dialer',
        api_name: null,
        type: 'telephony',
        source: 'extension',
        hosting: 'External',
        base_url: 'https://dialer.example.com',
    },

    'src/zoho-crm/widgets/lead-card/widget.json': {
        name: 'lead-card',
        url: 'http://127.0.0.1:59999/',
        location: 'Custom Related List',
    },
}

export async function writeFixtureProject(projectPath: string): Promise<void> {
    for (const [relativePath, content] of Object.entries(fixtureFiles)) {
        const filePath = join(projectPath, relativePath)
        await mkdir(dirname(filePath), { recursive: true })
        await writeFile(filePath, typeof content === 'string' ? content : JSON.stringify(content, null, 4))
    }

    const monthAgo = new Date(Date.now() - 30 * 24 * 3600 * 1000)
    await utimes(join(projectPath, stalePulledFile), monthAgo, monthAgo)

    await mkdir(join(projectPath, 'logs/pulls'), { recursive: true })
    await writeFile(
        resolveDailyLogFilePath(join(projectPath, defaultProjectSettings.logs.file)),
        `${logLines.join('\n')}\n`
    )
    for (const record of pullRecords) {
        await writeFile(join(projectPath, 'logs/pulls', `${record.id}.json`), JSON.stringify(record, null, 4))
    }
}

/**
 * Makes the project its own git repository with one commit, then leaves two changes uncommitted:
 * an edited function and a new note outside data/. Its own repository keeps the outer one out.
 */
export async function commitFixtureProject(projectPath: string): Promise<void> {
    const git = async (...args: string[]) => {
        const child = Bun.spawn(['git', '-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.com', ...args], {
            cwd: projectPath,
            stdout: 'ignore',
            stderr: 'inherit',
        })
        if ((await child.exited) !== 0) throw new Error(`git ${args.join(' ')} failed`)
    }

    await git('init', '-q', '-b', 'main')
    await git('add', '.')
    await git('commit', '-qm', 'pull: initial import')
    await writeFile(join(projectPath, 'data/zoho-crm/functions/score_lead/score_lead.deluge'), 'return 43;\n')
    await writeFile(join(projectPath, 'notes.md'), '# Notes\n')
}
