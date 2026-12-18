import { Command } from 'commander'

import { createCliPullProgress, reportPullResult, trackCliPullChanges } from '@zoho-studio/core'
import { crmArtifactGroups } from '@zoho-studio/zoho-crm'
import { pullWebhooks } from '@zoho-studio/zoho-crm/webhook'

export const pullWebhooksCommand = new Command('z-crm:webhooks:pull')
    .description('Download every Zoho CRM webhook, with its request body and authentication, into the project')
    .option('--id <zoho_id>', 'Pull one webhook')
    .action(async (options: { id?: string }) => {
        reportPullResult(await trackCliPullChanges(crmArtifactGroups.webhooks, () => pullWebhooks(createCliPullProgress('webhooks'), options)))
    })
