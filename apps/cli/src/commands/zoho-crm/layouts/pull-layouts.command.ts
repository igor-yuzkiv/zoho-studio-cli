import { Command } from 'commander'

import { createCliPullProgress, reportPullResult, trackCliPullChanges } from '@zoho-studio/core'
import { crmArtifactGroups } from '@zoho-studio/zoho-crm'
import { pullLayouts, type PullLayoutsOptions } from '@zoho-studio/zoho-crm/layout'

export const pullLayoutsCommand = new Command('z-crm:layouts:pull')
    .description(
        'Download the layouts of every local module, with their sections and formulas, into its layouts directory'
    )
    .option('--module <api_name>', 'Pull the layouts of a single module')
    .option('--id <zoho_id>', 'Pull one layout; needs --module')
    .action(async (options: PullLayoutsOptions) => {
        reportPullResult(await trackCliPullChanges(crmArtifactGroups.layouts, () => pullLayouts(options, createCliPullProgress('layouts'))))
    })
