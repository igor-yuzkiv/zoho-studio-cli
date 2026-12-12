import { logsDirName } from '../config'

import type { ProjectSettings } from './types'

export const defaultProjectSettings: ProjectSettings = {
    auth: {
        baseUrl: 'https://accounts.zoho.com',
        scopes: [
            'ZohoCRM.settings.modules.READ',
            'ZohoCRM.settings.modules.CREATE',
            'ZohoCRM.settings.fields.READ',
            'ZohoCRM.settings.fields.CREATE',
            'ZohoCRM.settings.layouts.READ',
            'ZohoCRM.settings.workflow_rules.READ',
            'ZohoCRM.settings.functions.READ',
            'ZohoCRM.org.READ',
            'ZohoCRM.modules.ALL',
            'ZohoCRM.apis.READ',
            'ZohoCRM.settings.automation_actions.READ',
            'ZohoCRM.settings.global_picklist.READ',
            'ZohoCRM.settings.profiles.READ',
            'ZohoCRM.settings.client_scripts.READ',
            'ZohoCRM.settings.static_resources.READ',
            'ZohoCRM.settings.transitions.READ',
            'ZohoCRM.settings.ALL',
        ],
    },
    api: {
        baseUrl: 'https://www.zohoapis.com',
        version: 'v8',
    },
    logs: {
        file: `${logsDirName}/zoho-studio-cli.log`,
    },
    presets: {
        'pull-crm': [
            'z-crm:org:info',
            'z-crm:modules:pull',
            'z-crm:fields:pull',
            'z-crm:layouts:pull',
            'z-crm:functions:pull',
            'z-crm:workflows:pull',
            'z-crm:workflow-actions:pull',
            'z-crm:blueprints:pull',
            'z-crm:webhooks:pull',
            'z-crm:global-picklists:pull',
            'z-crm:profiles:pull',
            'z-crm:client-scripts:pull',
            'z-crm:static-resources:pull',
            'z-crm:widgets:pull',
        ],
    },
    zohoCrm: {
        functions: {
            changelogTemplate: 'Deployed {date}',
            naming: {
                enabled: true,
                vendor: '',
                categoryPrefixes: {
                    Button: 'btn',
                    Automation: 'wf',
                    Schedule: 'sh',
                    'Related List': 'rl',
                    Standalone: 'sa',
                    Signals: 'sig',
                    'Validation Rule': 'vr',
                },
            },
        },
    },
}
