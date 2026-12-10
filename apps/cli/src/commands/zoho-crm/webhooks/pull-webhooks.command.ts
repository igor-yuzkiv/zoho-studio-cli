import { Command } from 'commander'

import { createCliPullProgress, reportPullResult, trackCliPullChanges } from '@zoho-studio/core'
import { crmArtifactGroups } from '@zoho-studio/zoho-crm'
import { pullWebhooks } from '@zoho-studio/zoho-crm/webhook'

export const pullWebhooksCommand = new Command('z-crm:webhooks:pull')
    .description('Download every Zoho CRM webhook, with its request body and authentication, into the project')
    .action(async () => {
        reportPullResult(await trackCliPullChanges(crmArtifactGroups.webhooks, () => pullWebhooks(createCliPullProgress('webhooks'))))
    })
