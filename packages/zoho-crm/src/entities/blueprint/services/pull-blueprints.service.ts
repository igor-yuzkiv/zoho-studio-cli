import {
    assertModuleName,
    assertSingleArtifactScope,
    createCommandLogger,
    delay,
    getProjectSettings,
    openArtifactSnapshot,
    resolveArtifactFileName,
    resolveSingleArtifactFileName,
    writeArtifactJson,
    sortForStableFileNames,
    summarizeRemovedArtifacts,
} from '@zoho-studio/core'
import type { PullProgress, PullResult } from '@zoho-studio/core'

import { describeRequestError } from '../../../api'
import { blueprintsDirName, zohoCrmDirName } from '../../../zoho-crm.config'
import { getModulesListRequest } from '../../module'
import { getBlueprintRequest, getBlueprintsListRequest, getBlueprintTransitionRequest, getBlueprintTransitionsRequest } from '../api'
import type { ZohoBlueprint } from '../blueprint.types'
import { describeBlueprintPullError, sortBlueprintParts } from '../blueprint.utils'

const delayBetweenBlueprintRequestsMs = 300

type FailedBlueprint = {
    name: string
    message: string
}

export type PullBlueprintsOptions = { module?: string; id?: string }

export async function pullBlueprints(options: PullBlueprintsOptions, progress: PullProgress): Promise<PullResult> {
    const logger = await createCommandLogger('z-crm:blueprints:pull')
    logger.info({ module: options.module ?? null, id: options.id ?? null }, 'Starting blueprints pull')

    assertSingleArtifactScope(options, 'module')
    const { projectPath } = await getProjectSettings()

    if (options.id !== undefined) {
        return pullSingleBlueprint(projectPath, options.id, logger)
    }
    const module = options.module ? assertModuleName(options.module) : undefined

    let blueprints: ZohoBlueprint[]
    let moduleId: string | undefined

    try {
        moduleId = module ? await resolveModuleId(module) : undefined
        blueprints = sortForStableFileNames(await getBlueprintsListRequest(module))
    } catch (error) {
        logger.error({ err: error }, 'Failed to fetch the blueprints list')
        throw new Error(describeRequestError(error), { cause: error })
    }

    logger.info({ total: blueprints.length }, 'Blueprints found')

    // Blueprints name a module by its legacy api_name (`Potentials` for `Deals`), so a single-module
    // pull recognises its files by the module id instead.
    const snapshot = await openArtifactSnapshot(projectPath, [zohoCrmDirName, blueprintsDirName], {
        owns: moduleId ? (record) => (record as ZohoBlueprint | null)?.module?.id === moduleId : undefined,
    })
    const takenFileNames = new Set(snapshot.keptFileNames)

    const failed: FailedBlueprint[] = []
    let savedBlueprints = 0
    progress.start(blueprints.length)

    try {
        for (const [index, blueprint] of blueprints.entries()) {
            if (index > 0) {
                await delay(delayBetweenBlueprintRequestsMs)
            }

            progress.update(blueprint.name)

            const fileName = resolveArtifactFileName(blueprint.name, blueprint.id, takenFileNames)
            takenFileNames.add(fileName)

            try {
                await snapshot.writeJson([zohoCrmDirName, blueprintsDirName, fileName], await fetchFullBlueprint(blueprint.id))

                savedBlueprints += 1
            } catch (error) {
                snapshot.keep([zohoCrmDirName, blueprintsDirName, fileName])
                failed.push({ name: blueprint.name, message: describeBlueprintPullError(error) })
                logger.error({ err: error, blueprint: blueprint.name }, 'Failed to pull a blueprint')
            }

            progress.increment()
        }
    } finally {
        progress.stop()
    }

    logger.info({ total: blueprints.length, saved: savedBlueprints, failed: failed.length }, 'Blueprints pull finished')

    const removedPaths = await snapshot.close()

    return {
        summary: [
            `Blueprints found: ${blueprints.length}`,
            `Blueprints saved: ${savedBlueprints}`,
            `Blueprints failed: ${failed.length}`,
            ...failed.map((failure) => `  - ${failure.name}: ${failure.message}`),
            ...summarizeRemovedArtifacts(removedPaths),
        ],
        failedCount: failed.length,
        removedPaths,
    }
}

/** The blueprint itself lists its transitions only in brief, so they are replaced with their full records. */
async function fetchFullBlueprint(id: string): Promise<ZohoBlueprint> {
    const blueprint = await getBlueprintRequest(id)
    const transitionIds = (blueprint.transitions ?? []).map((transition) => transition.id)

    if (transitionIds.length === 0) {
        return sortBlueprintParts(blueprint)
    }

    const fullTransitions = new Map(
        (await getBlueprintTransitionsRequest(transitionIds)).map((transition) => [transition.id, transition])
    )
    const transitions = (blueprint.transitions ?? []).map((brief) => fullTransitions.get(brief.id) ?? brief)

    return sortBlueprintParts({ ...blueprint, transitions })
}

/**
 * One blueprint, with each transition fetched on its own: the batch request leaves out the before
 * criteria. The other files of the folder stay as they are.
 */
async function pullSingleBlueprint(
    projectPath: string,
    id: string,
    logger: Awaited<ReturnType<typeof createCommandLogger>>
): Promise<PullResult> {
    let blueprint: ZohoBlueprint

    try {
        blueprint = await fetchBlueprintWithEachTransition(id)
    } catch (error) {
        logger.error({ err: error, id }, 'Failed to pull a blueprint')
        throw new Error(`Could not pull the blueprint with id "${id}": ${describeBlueprintPullError(error)}`, { cause: error })
    }

    const segments = [zohoCrmDirName, blueprintsDirName]
    const fileName = await resolveSingleArtifactFileName(projectPath, segments, blueprint)
    await writeArtifactJson(projectPath, [...segments, fileName], blueprint)
    logger.info({ id, fileName }, 'Blueprint pulled')

    return { summary: [`Blueprint saved: ${blueprint.name} (${fileName})`], failedCount: 0, removedPaths: [] }
}

async function fetchBlueprintWithEachTransition(id: string): Promise<ZohoBlueprint> {
    const blueprint = await getBlueprintRequest(id)
    const transitions: NonNullable<ZohoBlueprint['transitions']> = []

    for (const [index, brief] of (blueprint.transitions ?? []).entries()) {
        if (index > 0) {
            await delay(delayBetweenBlueprintRequestsMs)
        }

        transitions.push(await getBlueprintTransitionRequest(brief.id))
    }

    return sortBlueprintParts({ ...blueprint, transitions })
}

async function resolveModuleId(module: string): Promise<string> {
    const found = (await getModulesListRequest()).find((candidate) => candidate.api_name === module)

    if (!found) {
        throw new Error(`Zoho CRM has no module with api_name "${module}".`)
    }

    return found.id
}
