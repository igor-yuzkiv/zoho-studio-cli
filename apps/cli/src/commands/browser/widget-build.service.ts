import { basename } from 'node:path'

import { describeRequestError } from '@zoho-studio/zoho-crm'
import { downloadCrmWidgetBuildRequest } from '@zoho-studio/zoho-crm/widget'

import { resolveRequestedPath } from './artifact-files.service'

export type WidgetBuildDownload = { ok: true; fileName: string; bytes: Uint8Array } | { ok: false; status: number; error: string }

/**
 * Reads the widget's pulled metadata for its id, then asks Zoho for its package. Nothing is written to
 * the project: the browser saves the file.
 */
export async function downloadWidgetBuild(projectPath: string, metadataPath: string): Promise<WidgetBuildDownload> {
    if (!/^zoho-crm\/widgets\/[^/]+\.json$/.test(metadataPath)) {
        return { ok: false, status: 400, error: 'Not a pulled widget file.' }
    }

    const file = Bun.file(resolveRequestedPath(projectPath, metadataPath))

    if (!(await file.exists())) {
        return { ok: false, status: 404, error: 'Not found' }
    }

    const widget = (await file.json().catch(() => null)) as { widgets_id?: unknown; hosting?: unknown } | null

    if (typeof widget?.widgets_id !== 'string' || widget.hosting !== 'Internal') {
        return { ok: false, status: 400, error: 'Only a widget hosted by Zoho has a build to download.' }
    }

    try {
        const bytes = await downloadCrmWidgetBuildRequest(widget.widgets_id)

        return { ok: true, fileName: `${basename(metadataPath, '.json')}.zip`, bytes }
    } catch (error) {
        return { ok: false, status: 502, error: describeRequestError(error) }
    }
}
