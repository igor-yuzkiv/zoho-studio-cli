import { Command } from 'commander'

import { createCliPullProgress, reportPullResult, trackCliPullChanges } from '@zoho-studio/core'
import { crmArtifactGroups } from '@zoho-studio/zoho-crm'
import { pullFields, type PullFieldsOptions } from '@zoho-studio/zoho-crm/field'

export const pullFieldsCommand = new Command('z-crm:fields:pull')
    .description('Download the fields of every local module into its own fields directory')
    .option('--module <api_name>', 'Pull the fields of a single module')
    .option('--id <zoho_id>', 'Pull one field; needs --module')
    .action(async (options: PullFieldsOptions) => {
        reportPullResult(await trackCliPullChanges(crmArtifactGroups.fields, () => pullFields(options, createCliPullProgress('fields'))))
    })
