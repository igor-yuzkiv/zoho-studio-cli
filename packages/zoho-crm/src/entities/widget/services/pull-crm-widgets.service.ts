import {
    createCommandLogger,
    getProjectSettings,
    openArtifactSnapshot,
    resolveArtifactFileName,
    resolveSingleArtifactFileName,
    writeArtifactJson,
    summarizeRemovedArtifacts,
} from '@zoho-studio/core'
import type { PullProgress, PullResult } from '@zoho-studio/core'

import { describeRequestError } from '../../../api'
import { crmWidgetsDirName, zohoCrmDirName } from '../../../zoho-crm.config'
import { getCrmWidgetsListRequest } from '../api'
import type { CrmWidget } from '../widget.types'

/** Widgets of extensions may have no `api_name`, so the name falls back to the display name. */
export function crmWidgetFileBaseName(widget: CrmWidget): string {
    return widget.api_name || widget.name || ''
}

/** Writes the metadata of every widget of the organization into `data/zoho-crm/widgets/`, one file per widget. */
export type PullCrmWidgetsOptions = { id?: string }

export async function pullCrmWidgets(progress: PullProgress, options: PullCrmWidgetsOptions = {}): Promise<PullResult> {
    const logger = await createCommandLogger('z-crm:widgets:pull')
    logger.info({ id: options.id ?? null }, 'Starting widgets pull')

    const { projectPath } = await getProjectSettings()

    if (options.id !== undefined) {
        return pullSingleCrmWidget(projectPath, options.id)
    }

    let fetchedWidgets: CrmWidget[]

    try {
        fetchedWidgets = await getCrmWidgetsListRequest()
    } catch (error) {
        logger.error({ err: error }, 'Failed to fetch the widgets list')
        throw new Error(describeRequestError(error), { cause: error })
    }

    const widgets = [...fetchedWidgets].sort(
        (left, right) =>
            crmWidgetFileBaseName(left).localeCompare(crmWidgetFileBaseName(right)) ||
            String(left.widgets_id).localeCompare(String(right.widgets_id))
    )

    const snapshot = await openArtifactSnapshot(projectPath, [zohoCrmDirName, crmWidgetsDirName])
    const takenFileNames = new Set<string>()

    progress.start(widgets.length)

    try {
        for (const widget of widgets) {
            progress.update(widget.name)

            const fileName = resolveArtifactFileName(crmWidgetFileBaseName(widget), String(widget.widgets_id), takenFileNames)
            takenFileNames.add(fileName)

            await snapshot.writeJson([zohoCrmDirName, crmWidgetsDirName, fileName], widget)
            progress.increment()
        }
    } finally {
        progress.stop()
    }

    const removedPaths = await snapshot.close()

    logger.info({ total: widgets.length }, 'Widgets pull finished')

    return {
        summary: [`Widgets saved: ${widgets.length}`, ...summarizeRemovedArtifacts(removedPaths)],
        failedCount: 0,
        removedPaths,
    }
}

/** The metadata of one widget, taken from the list as in the full pull; widgets are keyed by `widgets_id`. */
async function pullSingleCrmWidget(projectPath: string, id: string): Promise<PullResult> {
    let widget: CrmWidget | undefined

    try {
        widget = (await getCrmWidgetsListRequest()).find((candidate) => String(candidate.widgets_id) === id)
    } catch (error) {
        throw new Error(`Could not pull the widget with id "${id}": ${describeRequestError(error)}`, { cause: error })
    }

    if (!widget) {
        throw new Error(`Could not pull the widget with id "${id}": Zoho CRM has no widget with this id.`)
    }

    const segments = [zohoCrmDirName, crmWidgetsDirName]
    const fileName = await resolveSingleArtifactFileName(
        projectPath,
        segments,
        { name: crmWidgetFileBaseName(widget), id },
        (record) => (record as CrmWidget | null)?.widgets_id
    )
    await writeArtifactJson(projectPath, [...segments, fileName], widget)

    return { summary: [`Saved the widget ${widget.name}: ${fileName}`], failedCount: 0, removedPaths: [] }
}
