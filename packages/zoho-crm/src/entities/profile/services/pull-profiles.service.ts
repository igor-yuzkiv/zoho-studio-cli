import { getProjectSettings } from '@zoho-studio/core'
import { describeRequestError } from '../../../api'
import { openArtifactSnapshot, pullSingleArtifact, resolveArtifactFileName, summarizeRemovedArtifacts } from '@zoho-studio/core'
import { createCommandLogger } from '@zoho-studio/core'
import type { PullProgress, PullResult } from '@zoho-studio/core'
import { profilesDirName, zohoCrmDirName } from '../../../zoho-crm.config'

import { getProfilesListRequest } from '../api'
import type { ZohoProfile } from '../profile.types'

export type PullProfilesOptions = { id?: string }

export async function pullProfiles(progress: PullProgress, options: PullProfilesOptions = {}): Promise<PullResult> {
    const logger = await createCommandLogger('z-crm:profiles:pull')
    logger.info({ id: options.id ?? null }, 'Starting profiles pull')

    const { projectPath } = await getProjectSettings()

    if (options.id !== undefined) {
        // Taken from the list, the record the full pull writes, so the file keeps the same shape.
        return pullSingleArtifact({
            projectPath,
            segments: [zohoCrmDirName, profilesDirName],
            id: options.id,
            label: 'profile',
            fetch: async (id) => {
                const profile = (await getProfilesListRequest()).find((candidate) => candidate.id === id)

                if (!profile) {
                    throw new Error(`Zoho CRM has no profile with id "${id}".`)
                }

                return profile
            },
            nameOf: (profile) => profile.api_name,
            describeError: describeRequestError,
        })
    }

    let profiles: ZohoProfile[]

    try {
        profiles = [...(await getProfilesListRequest())].sort(
            (left, right) => left.api_name.localeCompare(right.api_name) || left.id.localeCompare(right.id)
        )
    } catch (error) {
        logger.error({ err: error }, 'Failed to fetch the profiles list')
        throw new Error(describeRequestError(error), { cause: error })
    }

    logger.info({ total: profiles.length }, 'Profiles found')

    // Rewritten only once the list arrived, so a failed pull keeps the previous snapshot.
    const snapshot = await openArtifactSnapshot(projectPath, [zohoCrmDirName, profilesDirName])

    const takenFileNames = new Set<string>()

    progress.start(profiles.length)

    try {
        for (const profile of profiles) {
            progress.update(profile.api_name)

            const fileName = resolveArtifactFileName(profile.api_name, profile.id, takenFileNames)

            await snapshot.writeJson([zohoCrmDirName, profilesDirName, fileName], profile)
            takenFileNames.add(fileName)

            progress.increment()
        }
    } finally {
        progress.stop()
    }

    logger.info({ total: profiles.length }, 'Profiles pull finished')

    const removedPaths = await snapshot.close()

    return {
        summary: [`Profiles saved: ${profiles.length}`, ...summarizeRemovedArtifacts(removedPaths)],
        failedCount: 0,
        removedPaths,
    }
}
