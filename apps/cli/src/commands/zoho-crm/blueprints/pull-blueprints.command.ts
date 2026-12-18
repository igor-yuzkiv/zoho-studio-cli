import { Command } from 'commander'

import { createCliPullProgress, reportPullResult, trackCliPullChanges } from '@zoho-studio/core'
import { crmArtifactGroups } from '@zoho-studio/zoho-crm'
import { pullBlueprints, type PullBlueprintsOptions } from '@zoho-studio/zoho-crm/blueprint'

export const pullBlueprintsCommand = new Command('z-crm:blueprints:pull')
    .description('Download every Zoho CRM blueprint, with its states and full transitions, into the project')
    .option('--module <api_name>', 'Pull the blueprints of a single module')
    .option('--id <zoho_id>', 'Pull one blueprint, fetching each transition on its own so the before criteria come through')
    .action(async (options: PullBlueprintsOptions) => {
        reportPullResult(await trackCliPullChanges(crmArtifactGroups.blueprints, () => pullBlueprints(options, createCliPullProgress('blueprints'))))
    })
