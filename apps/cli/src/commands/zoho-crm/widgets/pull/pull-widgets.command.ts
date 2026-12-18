import { Command } from 'commander'

import { createCliPullProgress, reportPullResult, trackCliPullChanges } from '@zoho-studio/core'
import { crmArtifactGroups } from '@zoho-studio/zoho-crm'
import { pullCrmWidgets } from '@zoho-studio/zoho-crm/widget'

export const pullWidgetsCommand = new Command('z-crm:widgets:pull')
    .description('Download the metadata of every Zoho CRM widget of the organization into the project')
    .option('--id <zoho_id>', 'Pull the metadata of one widget, by its widgets_id')
    .action(async (options: { id?: string }) => {
        reportPullResult(await trackCliPullChanges(crmArtifactGroups.widgets, () => pullCrmWidgets(createCliPullProgress('widgets'), options)))
    })
