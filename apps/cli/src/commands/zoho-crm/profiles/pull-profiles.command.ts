import { Command } from 'commander'

import { createCliPullProgress, reportPullResult, trackCliPullChanges } from '@zoho-studio/core'
import { crmArtifactGroups } from '@zoho-studio/zoho-crm'
import { pullProfiles } from '@zoho-studio/zoho-crm/profile'

export const pullProfilesCommand = new Command('z-crm:profiles:pull')
    .description('Download every Zoho CRM profile into the project')
    .action(async () => {
        reportPullResult(await trackCliPullChanges(crmArtifactGroups.profiles, () => pullProfiles(createCliPullProgress('profiles'))))
    })
