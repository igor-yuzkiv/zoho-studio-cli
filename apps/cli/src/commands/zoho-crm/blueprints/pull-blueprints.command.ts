import { Command } from 'commander'

import { createCliPullProgress, reportPullResult } from '@zoho-studio/core'
import { pullBlueprints, type PullBlueprintsOptions } from '@zoho-studio/zoho-crm/blueprint'

export const pullBlueprintsCommand = new Command('z-crm:blueprints:pull')
    .description('Download every Zoho CRM blueprint, with its states and full transitions, into the project')
    .option('--module <api_name>', 'Pull the blueprints of a single module')
    .action(async (options: PullBlueprintsOptions) => {
        reportPullResult(await pullBlueprints(options, createCliPullProgress('blueprints')))
    })
