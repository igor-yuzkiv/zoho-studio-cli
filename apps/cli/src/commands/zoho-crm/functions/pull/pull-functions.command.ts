import { Command } from 'commander'

import { createCliPullProgress, reportPullResult, trackCliPullChanges } from '@zoho-studio/core'
import { crmArtifactGroups } from '@zoho-studio/zoho-crm'
import { pullFunctions } from '@zoho-studio/zoho-crm/function'

export const pullFunctionsCommand = new Command('z-crm:functions:pull')
    .description('Download every Zoho function into the project functions directory')
    .option('--id <zoho_id>', 'Pull one function, its metadata and code')
    .action(async (options: { id?: string }) => {
        reportPullResult(await trackCliPullChanges(crmArtifactGroups.functions, () => pullFunctions(createCliPullProgress('functions'), options)))
    })
