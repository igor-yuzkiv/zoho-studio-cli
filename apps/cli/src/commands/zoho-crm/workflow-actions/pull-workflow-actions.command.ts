import { Command } from 'commander'

import { createCliPullProgress, reportPullResult, trackCliPullChanges } from '@zoho-studio/core'
import { crmArtifactGroups } from '@zoho-studio/zoho-crm'
import { pullWorkflowActions, type PullWorkflowActionsOptions, workflowActionTypes } from '@zoho-studio/zoho-crm/workflow-action'

export const pullWorkflowActionsCommand = new Command('z-crm:workflow-actions:pull')
    .description('Download every Zoho CRM workflow action, with its full configuration, into the project')
    .option('--module <api_name>', 'Pull the workflow actions of a single module')
    .option('--type <action_type>', `Pull a single action type (${workflowActionTypes.join(', ')})`)
    .option('--id <zoho_id>', 'Pull one workflow action; needs --type')
    .action(async (options: PullWorkflowActionsOptions) => {
        reportPullResult(await trackCliPullChanges(crmArtifactGroups.workflowActions, () => pullWorkflowActions(options, createCliPullProgress('workflow actions'))))
    })
