import { Command } from 'commander'

import { createCliPullProgress, reportPullResult, trackCliPullChanges } from '@zoho-studio/core'
import { crmArtifactGroups } from '@zoho-studio/zoho-crm'
import { pullStaticResources } from '@zoho-studio/zoho-crm/static-resource'

export const pullStaticResourcesCommand = new Command('z-crm:static-resources:pull')
    .description('Download every Zoho CRM static resource into the project static resources directory')
    .option('--id <zoho_id>', 'Pull one static resource, its metadata and file')
    .action(async (options: { id?: string }) => {
        reportPullResult(await trackCliPullChanges(crmArtifactGroups.staticResources, () => pullStaticResources(createCliPullProgress('static resources'), options)))
    })
