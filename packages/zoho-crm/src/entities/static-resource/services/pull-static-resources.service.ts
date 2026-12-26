import { getProjectSettings } from '@zoho-studio/core'
import { openArtifactSnapshot, summarizeRemovedArtifacts, writeArtifactBytes, writeArtifactJson } from '@zoho-studio/core'
import { createCommandLogger, pullFinishLevel } from '@zoho-studio/core'
import type { PullFailure, PullProgress, PullResult } from '@zoho-studio/core'
import { describeRequestError, pullFailureLevel } from '../../../api'
import { staticResourcesDirName, zohoCrmDirName } from '../../../zoho-crm.config'

import { getStaticResourceContentRequest, getStaticResourcesListRequest } from '../api'
import type { StaticResource } from '../static-resource.types'
import { staticResourceContentFilePath, staticResourceMetadataFilePath } from '../static-resource.utils'

export type PullStaticResourcesOptions = { id?: string }

export async function pullStaticResources(progress: PullProgress, options: PullStaticResourcesOptions = {}): Promise<PullResult> {
    const logger = await createCommandLogger('z-crm:static-resources:pull')
    logger.info({ id: options.id ?? null }, 'Starting static resources pull')

    const { projectPath } = await getProjectSettings()

    if (options.id !== undefined) {
        return pullSingleStaticResource(projectPath, options.id)
    }

    let resources: StaticResource[]

    try {
        resources = await getStaticResourcesListRequest()
    } catch (error) {
        throw new Error(describeRequestError(error), { cause: error })
    }

    logger.info({ total: resources.length }, 'Static resources found')

    // The directory mirrors exactly what this pull returned, so stale resources are dropped.
    const snapshot = await openArtifactSnapshot(projectPath, [zohoCrmDirName, staticResourcesDirName])

    const failed: PullFailure[] = []

    progress.start(resources.length)

    try {
        for (const resource of resources) {
            progress.update(resource.name)
            await snapshot.writeJson(staticResourceMetadataFilePath(resource), resource)

            try {
                if (!resource.uri) {
                    throw new Error('Zoho returned no uri for the file')
                }

                const content = await getStaticResourceContentRequest(resource.uri)
                await snapshot.writeBytes(staticResourceContentFilePath(resource), content)
            } catch (error) {
                snapshot.keep(staticResourceContentFilePath(resource))
                failed.push({
                    name: `${resource.name} (${resource.source})`,
                    message: describeRequestError(error),
                })
                logger[pullFailureLevel(error)]({ err: error, resourceId: resource.id }, 'Failed to fetch static resource file')
            }

            progress.increment()
        }
    } finally {
        progress.stop()
    }

    const downloaded = resources.length - failed.length
    logger[pullFinishLevel(failed)]({ total: resources.length, downloaded, failed: failed.length }, 'Static resources pull finished')

    const removedPaths = await snapshot.close()

    return {
        summary: [
            `Static resources found: ${resources.length}`,
            `Metadata saved: ${resources.length}`,
            `Files downloaded: ${downloaded}`,
            `Files failed: ${failed.length}`,
            ...failed.map((failure) => `  - ${failure.name}: ${failure.message}`),
            ...summarizeRemovedArtifacts(removedPaths),
        ],
        failures: failed,
        removedPaths,
    }
}

/** One resource, metadata and file. The metadata is taken from the list, as in the full pull. */
async function pullSingleStaticResource(projectPath: string, id: string): Promise<PullResult> {
    let resource: StaticResource | undefined
    let content: Uint8Array

    try {
        resource = (await getStaticResourcesListRequest()).find((candidate) => candidate.id === id)

        if (!resource) {
            throw new Error(`Zoho CRM has no static resource with id "${id}".`)
        }

        if (!resource.uri) {
            throw new Error('Zoho returned no uri for the file')
        }

        content = await getStaticResourceContentRequest(resource.uri)
    } catch (error) {
        throw new Error(`Could not pull the static resource with id "${id}": ${describeRequestError(error)}`, {
            cause: error,
        })
    }

    await writeArtifactJson(projectPath, staticResourceMetadataFilePath(resource), resource)
    await writeArtifactBytes(projectPath, staticResourceContentFilePath(resource), content)

    return { summary: [`Saved the static resource ${resource.name}`], failures: [], removedPaths: [] }
}
