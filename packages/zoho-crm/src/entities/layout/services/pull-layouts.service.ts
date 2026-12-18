import { getProjectSettings, pullSingleArtifact, summarizeRemovedArtifacts } from '@zoho-studio/core'
import { layoutsDirName, modulesDirName, zohoCrmDirName } from '../../../zoho-crm.config'
import { createCommandLogger } from '@zoho-studio/core'
import type { PullProgress, PullResult } from '@zoho-studio/core'
import { delay } from '@zoho-studio/core'
import { resolveLocalModuleNames } from '../../module'

import { getLayoutsListRequest } from '../api'
import { saveModuleLayouts } from './save-module-layouts.service'

const delayBetweenModuleRequestsMs = 300

type FailedModule = {
    apiName: string
    message: string
}

export type PullLayoutsOptions = { module?: string; id?: string }

export async function pullLayouts(options: PullLayoutsOptions, progress: PullProgress): Promise<PullResult> {
    const logger = await createCommandLogger('z-crm:layouts:pull')
    logger.info({ module: options.module ?? null, id: options.id ?? null }, 'Starting layouts pull')

    if (options.id !== undefined && options.module === undefined) {
        throw new Error('--id needs --module: Zoho looks a layout up within its module.')
    }

    const { projectPath } = await getProjectSettings()

    if (options.id !== undefined) {
        const [moduleName] = await resolveLocalModuleNames(projectPath, options.module)

        // Taken from the module's list, the record the full pull writes, so the file keeps its shape.
        return pullSingleArtifact({
            projectPath,
            segments: [zohoCrmDirName, modulesDirName, moduleName!, layoutsDirName],
            id: options.id,
            label: 'layout',
            fetch: async (id) => {
                const layout = (await getLayoutsListRequest(moduleName!)).find((candidate) => candidate.id === id)

                if (!layout) {
                    throw new Error(`the module ${moduleName} has no layout with this id.`)
                }

                return layout
            },
            nameOf: (layout) => layout.api_name,
            describeError: (error) => (error instanceof Error ? error.message : String(error)),
        })
    }
    const moduleNames = await resolveLocalModuleNames(projectPath, options.module)

    logger.info({ modules: moduleNames.length }, 'Local modules found')

    const removedPaths: string[] = []
    const failed: FailedModule[] = []
    let savedLayouts = 0
    progress.start(moduleNames.length)

    try {
        for (const [index, moduleName] of moduleNames.entries()) {
            if (index > 0) {
                await delay(delayBetweenModuleRequestsMs)
            }

            progress.update(moduleName)

            try {
                const layouts = await getLayoutsListRequest(moduleName)

                // Rewritten only once the module answered, so a failed pull keeps the previous snapshot.
                removedPaths.push(...(await saveModuleLayouts(projectPath, moduleName, layouts)))

                savedLayouts += layouts.length
            } catch (error) {
                failed.push({
                    apiName: moduleName,
                    message: error instanceof Error ? error.message : String(error),
                })
                logger.error({ err: error, module: moduleName }, 'Failed to pull module layouts')
            }

            progress.increment()
        }
    } finally {
        progress.stop()
    }

    logger.info({ modules: moduleNames.length, layouts: savedLayouts, failed: failed.length }, 'Layouts pull finished')

    return {
        summary: [
            `Modules processed: ${moduleNames.length}`,
            `Layouts saved: ${savedLayouts}`,
            `Modules failed: ${failed.length}`,
            ...failed.map((failure) => `  - ${failure.apiName}: ${failure.message}`),
            ...summarizeRemovedArtifacts(removedPaths),
        ],
        failedCount: failed.length,
        removedPaths,
    }
}
