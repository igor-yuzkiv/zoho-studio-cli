import { Command } from 'commander'

import { createCliPullProgress, reportPullResult, trackCliPullChanges } from '@zoho-studio/core'
import { crmArtifactGroups } from '@zoho-studio/zoho-crm'
import { pullWorkflows, type PullWorkflowsOptions } from '@zoho-studio/zoho-crm/workflow-rule'

export const pullWorkflowsCommand = new Command('z-crm:workflows:pull')
    .description('Download every Zoho CRM workflow rule, with its conditions and actions, into the project')
    .option('--module <api_name>', 'Pull the workflow rules of a single module')
    .option('--id <zoho_id>', 'Pull one workflow rule')
    .action(async (options: PullWorkflowsOptions) => {
        reportPullResult(await trackCliPullChanges(crmArtifactGroups.workflows, () => pullWorkflows(options, createCliPullProgress('workflow rules'))))
    })
