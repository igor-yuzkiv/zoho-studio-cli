import { getProjectSettings } from '@zoho-studio/core'
import {
    assertSingleArtifactScope,
    isRecordOfModule,
    openArtifactSnapshot,
    pullSingleArtifact,
    resolveArtifactFileName,
    sortForStableFileNames,
    summarizeRemovedArtifacts,
    type ArtifactSnapshot,
} from '@zoho-studio/core'
import { createCommandLogger } from '@zoho-studio/core'
import type { PullProgress, PullResult } from '@zoho-studio/core'
import { assertModuleName, delay } from '@zoho-studio/core'
import { workflowActionsDirName, zohoCrmDirName } from '../../../zoho-crm.config'

import { getWorkflowActionRequest, getWorkflowActionsListRequest } from '../api'
import { workflowActionTypes, type WorkflowActionType, type ZohoWorkflowAction } from '../workflow-action.types'
import { assertWorkflowActionType, describePullError, toWorkflowActionDirName } from '../workflow-action.utils'

const delayBetweenActionRequestsMs = 300

type PendingAction = {
    type: WorkflowActionType
    action: ZohoWorkflowAction
    snapshot: ArtifactSnapshot
    /** The file names its directory already holds, so a collision resolves against them. */
    takenFileNames: Set<string>
}

/** One line of the run summary: a failure, or an action saved without its details. */
type PullNote = {
    name: string
    message: string
}

export type PullWorkflowActionsOptions = { module?: string; type?: string; id?: string }

export async function pullWorkflowActions(
    options: PullWorkflowActionsOptions,
    progress: PullProgress
): Promise<PullResult> {
    const logger = await createCommandLogger('z-crm:workflow-actions:pull')
    logger.info(
        { module: options.module ?? null, type: options.type ?? null, id: options.id ?? null },
        'Starting workflow actions pull'
    )

    assertSingleArtifactScope(options, 'module')

    if (options.id !== undefined) {
        return pullSingleWorkflowAction(options.id, options.type)
    }

    const { projectPath } = await getProjectSettings()
    const module = options.module ? assertModuleName(options.module) : undefined
    const types = options.type ? [assertWorkflowActionType(options.type)] : [...workflowActionTypes]

    const failed: PullNote[] = []
    const listedByType = new Map<WorkflowActionType, ZohoWorkflowAction[]>()

    for (const [index, type] of types.entries()) {
        if (index > 0) {
            await delay(delayBetweenActionRequestsMs)
        }

        try {
            listedByType.set(type, sortForStableFileNames(await getWorkflowActionsListRequest(type, module)))
        } catch (error) {
            failed.push({ name: type, message: describePullError(error) })
            logger.error({ err: error, type }, 'Failed to fetch a workflow actions list')
        }
    }

    // Only a type Zoho answered for is rewritten, so a failed list keeps the previous snapshot.
    const pending: PendingAction[] = []
    const snapshots: ArtifactSnapshot[] = []

    for (const [type, actions] of listedByType) {
        const snapshot = await openTypeSnapshot(projectPath, type, module)
        const takenFileNames = new Set(snapshot.keptFileNames)

        snapshots.push(snapshot)
        pending.push(...actions.map((action) => ({ type, action, snapshot, takenFileNames })))
    }

    logger.info({ total: pending.length, types: listedByType.size }, 'Workflow actions found')

    const savedFromList: string[] = []
    let savedActions = 0
    progress.start(pending.length)

    try {
        for (const [index, { type, action, snapshot, takenFileNames }] of pending.entries()) {
            if (index > 0) {
                await delay(delayBetweenActionRequestsMs)
            }

            progress.update(`${type}: ${action.name}`)

            const fileName = resolveArtifactFileName(action.name, action.id, takenFileNames)
            const fileSegments = [zohoCrmDirName, workflowActionsDirName, toWorkflowActionDirName(type), fileName]
            takenFileNames.add(fileName)

            try {
                // The list omits what an action actually does, so the full record is fetched per action.
                const details = await getWorkflowActionRequest(type, action.id)

                // Zoho reports no details for some actions it lists quite normally. Keeping the
                // list entry loses nothing for a field update or a task, and for the other types
                // it keeps a partial record rather than dropping the action from the project.
                if (!details) {
                    savedFromList.push(`${type}: ${action.name}`)
                    logger.warn({ type, action: action.name }, 'Saved a workflow action from the list')
                }

                await snapshot.writeJson(fileSegments, details ?? action)

                savedActions += 1
            } catch (error) {
                snapshot.keep(fileSegments)
                failed.push({ name: `${type}: ${action.name}`, message: describePullError(error) })
                logger.error({ err: error, type, action: action.name }, 'Failed to pull a workflow action')
            }

            progress.increment()
        }
    } finally {
        progress.stop()
    }

    logger.info(
        {
            total: pending.length,
            saved: savedActions,
            savedFromList: savedFromList.length,
            failed: failed.length,
        },
        'Workflow actions pull finished'
    )

    const removedPaths: string[] = []

    for (const snapshot of snapshots) {
        removedPaths.push(...(await snapshot.close()))
    }

    return {
        summary: [
            `Workflow actions found: ${pending.length}`,
            `Workflow actions saved: ${savedActions}`,
            `Saved from the list, because Zoho returned no details: ${savedFromList.length}`,
            ...savedFromList.map((name) => `  - ${name}`),
            `Failures: ${failed.length}`,
            ...failed.map((failure) => `  - ${failure.name}: ${failure.message}`),
            ...summarizeRemovedArtifacts(removedPaths),
        ],
        failedCount: failed.length,
        removedPaths,
    }
}

/** The request for one action is addressed by its type, so `--id` needs `--type` too. */
async function pullSingleWorkflowAction(id: string, type: string | undefined): Promise<PullResult> {
    if (type === undefined) {
        throw new Error('--id needs --type: Zoho addresses a workflow action by its type and id.')
    }

    const actionType = assertWorkflowActionType(type)
    const { projectPath } = await getProjectSettings()

    return pullSingleArtifact({
        projectPath,
        segments: [zohoCrmDirName, workflowActionsDirName, toWorkflowActionDirName(actionType)],
        id,
        label: `${actionType} action`,
        fetch: async (actionId) => {
            const action = await getWorkflowActionRequest(actionType, actionId)

            if (!action) {
                throw new Error(`Zoho CRM returned no ${actionType} action for id "${actionId}".`)
            }

            return action
        },
        describeError: describePullError,
    })
}

/** A full pull mirrors what Zoho returned; a single-module pull owns only that module's actions. */
function openTypeSnapshot(
    projectPath: string,
    type: WorkflowActionType,
    module: string | undefined
): Promise<ArtifactSnapshot> {
    return openArtifactSnapshot(projectPath, [zohoCrmDirName, workflowActionsDirName, toWorkflowActionDirName(type)], {
        owns: module ? (record) => isRecordOfModule(record, module) : undefined,
    })
}
