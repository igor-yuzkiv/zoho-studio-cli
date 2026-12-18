import { Command } from 'commander'

import { createCliPullProgress, reportPullResult, trackCliPullChanges } from '@zoho-studio/core'
import { crmArtifactGroups } from '@zoho-studio/zoho-crm'
import { pullClientScripts } from '@zoho-studio/zoho-crm/client-script'

export const pullClientScriptsCommand = new Command('z-crm:client-scripts:pull')
    .description('Download every Zoho CRM client script into the project client scripts directory')
    .option('--id <zoho_id>', 'Pull one client script, its metadata and source')
    .action(async (options: { id?: string }) => {
        reportPullResult(await trackCliPullChanges(crmArtifactGroups.clientScripts, () => pullClientScripts(createCliPullProgress('client script pages'), options)))
    })
