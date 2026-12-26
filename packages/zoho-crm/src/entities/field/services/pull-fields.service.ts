import { getProjectSettings, summarizeRemovedArtifacts, writeArtifactJson } from '@zoho-studio/core'
import { describeRequestError, pullFailureLevel } from '../../../api'
import { fieldsDirName, modulesDirName, zohoCrmDirName } from '../../../zoho-crm.config'
import { createCommandLogger, pullFinishLevel } from '@zoho-studio/core'
import type { PullFailure, PullProgress, PullResult } from '@zoho-studio/core'
import { delay } from '@zoho-studio/core'
import { resolveLocalModuleNames } from '../../module'

import { getFieldsListRequest } from '../api'
import { resolveFieldFileName } from '../field.utils'
import { saveModuleFields } from './save-module-fields.service'

const delayBetweenModuleRequestsMs = 300

export type PullFieldsOptions = { module?: string; id?: string }

export async function pullFields(options: PullFieldsOptions, progress: PullProgress): Promise<PullResult> {
    const logger = await createCommandLogger('z-crm:fields:pull')
    logger.info({ module: options.module ?? null, id: options.id ?? null }, 'Starting fields pull')

    if (options.id !== undefined && options.module === undefined) {
        throw new Error('--id needs --module: Zoho looks a field up within its module.')
    }

    const { projectPath } = await getProjectSettings()

    if (options.id !== undefined) {
        const [moduleName] = await resolveLocalModuleNames(projectPath, options.module)

        return pullSingleField(projectPath, moduleName!, options.id)
    }
    const moduleNames = await resolveLocalModuleNames(projectPath, options.module)

    logger.info({ modules: moduleNames.length }, 'Local modules found')

    const removedPaths: string[] = []
    const failed: PullFailure[] = []
    let savedFields = 0
    progress.start(moduleNames.length)

    try {
        for (const [index, moduleName] of moduleNames.entries()) {
            if (index > 0) {
                await delay(delayBetweenModuleRequestsMs)
            }

            progress.update(moduleName)

            try {
                const fields = await getFieldsListRequest(moduleName)

                // Rewritten only once the module answered, so a failed pull keeps the previous snapshot.
                removedPaths.push(...(await saveModuleFields(projectPath, moduleName, fields)))

                savedFields += fields.length
            } catch (error) {
                failed.push({
                    name: moduleName,
                    message: describeRequestError(error),
                })
                logger[pullFailureLevel(error)]({ err: error, module: moduleName }, 'Failed to pull module fields')
            }

            progress.increment()
        }
    } finally {
        progress.stop()
    }

    logger[pullFinishLevel(failed)]({ modules: moduleNames.length, fields: savedFields, failed: failed.length }, 'Fields pull finished')

    return {
        summary: [
            `Modules processed: ${moduleNames.length}`,
            `Fields saved: ${savedFields}`,
            `Modules failed: ${failed.length}`,
            ...failed.map((failure) => `  - ${failure.name}: ${failure.message}`),
            ...summarizeRemovedArtifacts(removedPaths),
        ],
        failures: failed,
        removedPaths,
    }
}

/** One field, taken from its module's list as in the full pull; the module's other fields stay. */
async function pullSingleField(projectPath: string, moduleName: string, id: string): Promise<PullResult> {
    let field: Awaited<ReturnType<typeof getFieldsListRequest>>[number] | undefined

    try {
        field = (await getFieldsListRequest(moduleName)).find((candidate) => candidate.id === id)
    } catch (error) {
        throw new Error(`Could not pull the field with id "${id}": ${describeRequestError(error)}`, {
            cause: error,
        })
    }

    if (!field) {
        throw new Error(`Could not pull the field with id "${id}": the module ${moduleName} has no field with this id.`)
    }

    const fileName = resolveFieldFileName(field.api_name)
    await writeArtifactJson(projectPath, [zohoCrmDirName, modulesDirName, moduleName, fieldsDirName, fileName], field)

    return { summary: [`Saved the field ${moduleName}.${field.api_name}: ${fileName}`], failures: [], removedPaths: [] }
}
