import {
    createCommandLogger,
    getProjectSettings,
    openArtifactSnapshot,
    resolveArtifactFileName,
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
export async function pullCrmWidgets(progress: PullProgress): Promise<PullResult> {
    const logger = await createCommandLogger('z-crm:widgets:pull')
    logger.info('Starting widgets pull')

    const { projectPath } = await getProjectSettings()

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
