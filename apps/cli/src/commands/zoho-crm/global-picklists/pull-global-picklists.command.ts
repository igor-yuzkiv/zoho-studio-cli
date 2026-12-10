import { Command } from 'commander'

import { createCliPullProgress, reportPullResult, trackCliPullChanges } from '@zoho-studio/core'
import { crmArtifactGroups } from '@zoho-studio/zoho-crm'
import { pullGlobalPicklists } from '@zoho-studio/zoho-crm/global-picklist'

export const pullGlobalPicklistsCommand = new Command('z-crm:global-picklists:pull')
    .description('Download every Zoho CRM global picklist, with its values, into the project')
    .action(async () => {
        reportPullResult(await trackCliPullChanges(crmArtifactGroups.globalPicklists, () => pullGlobalPicklists(createCliPullProgress('global picklists'))))
    })
