import { Command } from 'commander'

import { createCliPullProgress, reportPullResult, trackCliPullChanges } from '@zoho-studio/core'
import { crmArtifactGroups } from '@zoho-studio/zoho-crm'
import { pullStaticResources } from '@zoho-studio/zoho-crm/static-resource'

export const pullStaticResourcesCommand = new Command('z-crm:static-resources:pull')
    .description('Download every Zoho CRM static resource into the project static resources directory')
    .action(async () => {
        reportPullResult(await trackCliPullChanges(crmArtifactGroups.staticResources, () => pullStaticResources(createCliPullProgress('static resources'))))
    })
