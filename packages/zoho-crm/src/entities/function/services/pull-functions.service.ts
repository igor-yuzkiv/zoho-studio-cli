import { getProjectSettings } from '@zoho-studio/core'
import { openArtifactSnapshot, summarizeRemovedArtifacts } from '@zoho-studio/core'
import { createCommandLogger } from '@zoho-studio/core'
import type { PullProgress, PullResult } from '@zoho-studio/core'
import { delay, writeArtifactJson, writeArtifactText } from '@zoho-studio/core'
import { functionsDirName, zohoCrmDirName } from '../../../zoho-crm.config'

import { getFunctionCodeRequest, getFunctionsListRequest } from '../api'
import type { ZohoFunction } from '../function.types'
import { functionCodeFilePath, functionMetadataFilePath } from '../function.utils'

const delayBetweenCodeRequestsMs = 300

type FailedFunction = {
    name: string
    apiName: string
    message: string
}

export type PullFunctionsOptions = { id?: string }

export async function pullFunctions(progress: PullProgress, options: PullFunctionsOptions = {}): Promise<PullResult> {
    const logger = await createCommandLogger('z-crm:functions:pull')
    logger.info({ id: options.id ?? null }, 'Starting functions pull')

    const { projectPath } = await getProjectSettings()

    if (options.id !== undefined) {
        return pullSingleFunction(projectPath, options.id)
    }

    let functions: ZohoFunction[]

    try {
        functions = await getFunctionsListRequest()
    } catch (error) {
        logger.error({ err: error }, 'Failed to fetch the functions list')
        throw error
    }

    logger.info({ total: functions.length }, 'Functions found')

    // The directory mirrors exactly what this pull returned, and what Zoho no longer has moves to data/.removed/.
    const snapshot = await openArtifactSnapshot(projectPath, [zohoCrmDirName, functionsDirName])

    for (const zohoFunction of functions) {
        await snapshot.writeJson(functionMetadataFilePath(zohoFunction), zohoFunction)
    }

    const failed: FailedFunction[] = []

    progress.start(functions.length)

    try {
        for (const [index, zohoFunction] of functions.entries()) {
            if (index > 0) {
                await delay(delayBetweenCodeRequestsMs)
            }

            progress.update(zohoFunction.name)

            try {
                const code = await getFunctionCodeRequest(zohoFunction.id)
                await snapshot.writeText(functionCodeFilePath(zohoFunction), code)
            } catch (error) {
                snapshot.keep(functionCodeFilePath(zohoFunction))
                failed.push({
                    name: zohoFunction.name,
                    apiName: zohoFunction.api_name,
                    message: error instanceof Error ? error.message : String(error),
                })
                logger.error(
                    { err: error, functionId: zohoFunction.id, apiName: zohoFunction.api_name },
                    'Failed to fetch function code'
                )
            }

            progress.increment()
        }
    } finally {
        progress.stop()
    }

    const downloaded = functions.length - failed.length
    logger.info({ total: functions.length, downloaded, failed: failed.length }, 'Functions pull finished')

    const removedPaths = await snapshot.close()

    return {
        summary: [
            `Functions found: ${functions.length}`,
            `Metadata saved: ${functions.length}`,
            `Code downloaded: ${downloaded}`,
            `Code failed: ${failed.length}`,
            ...failed.map((failure) => `  - ${failure.name} (${failure.apiName}): ${failure.message}`),
            ...summarizeRemovedArtifacts(removedPaths),
        ],
        failedCount: failed.length,
        removedPaths,
    }
}

/**
 * One function, metadata and code. The metadata comes from the list rather than from
 * `/settings/functions/{id}`, so it has the same shape a full pull writes and switching between
 * the two does not rewrite the file.
 */
async function pullSingleFunction(projectPath: string, id: string): Promise<PullResult> {
    let zohoFunction: ZohoFunction | undefined
    let code: string

    try {
        zohoFunction = (await getFunctionsListRequest()).find((candidate) => candidate.id === id)

        if (!zohoFunction) {
            throw new Error(`Zoho CRM has no function with id "${id}".`)
        }

        code = await getFunctionCodeRequest(zohoFunction.id)
    } catch (error) {
        throw new Error(`Could not pull the function with id "${id}": ${error instanceof Error ? error.message : String(error)}`, {
            cause: error,
        })
    }

    await writeArtifactJson(projectPath, functionMetadataFilePath(zohoFunction), zohoFunction)
    await writeArtifactText(projectPath, functionCodeFilePath(zohoFunction), code)

    return {
        summary: [`Saved the function ${zohoFunction.name}: ${functionMetadataFilePath(zohoFunction).slice(2).join('/')}`],
        failedCount: 0,
        removedPaths: [],
    }
}
