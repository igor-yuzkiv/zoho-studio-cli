import { Command } from 'commander'

import { createCliPullProgress, reportPullResult, trackCliPullChanges } from '@zoho-studio/core'
import { crmArtifactGroups } from '@zoho-studio/zoho-crm'
import { pullModules } from '@zoho-studio/zoho-crm/module'

export const pullModulesCommand = new Command('z-crm:modules:pull')
    .description('Download the metadata of every Zoho CRM module into the project modules directory')
    .option('--id <zoho_id>', 'Pull the metadata of one module, without its fields and layouts')
    .action(async (options: { id?: string }) => {
        const progress = createCliPullProgress('modules')
        reportPullResult(await trackCliPullChanges(crmArtifactGroups.modules, () => pullModules(progress, options)))
    })
