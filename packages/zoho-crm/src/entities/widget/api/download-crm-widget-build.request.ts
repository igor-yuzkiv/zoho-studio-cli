import { isAxiosError } from 'axios'

import { crmClient } from '../../../api'

import { crmWidgetsApiVersion } from './get-crm-widgets-list.request'

const zipSignature = [0x50, 0x4b, 0x03, 0x04]

function isZip(bytes: Uint8Array): boolean {
    return zipSignature.every((byte, index) => bytes[index] === byte)
}

/** An error body arrives as bytes too, so it is parsed back into JSON for `describeRequestError`. */
function decodeErrorBody(error: unknown): unknown {
    const data: unknown = isAxiosError(error) ? error.response?.data : undefined

    // axios hands over a Node Buffer under Bun and an ArrayBuffer in a browser.
    if (isAxiosError(error) && error.response && (data instanceof ArrayBuffer || data instanceof Uint8Array)) {
        try {
            error.response.data = JSON.parse(new TextDecoder().decode(data))
        } catch {
            error.response.data = undefined
        }
    }

    return error
}

/**
 * The package of a widget hosted by Zoho (`hosting: "Internal"`), as Zoho stores it: the built `app/`
 * folder in a zip. Undocumented; see zoho-findings/ua/services/crm/widget-download-archive.md.
 */
export async function downloadCrmWidgetBuildRequest(widgetId: string): Promise<Uint8Array> {
    const response = await crmClient
        .get<ArrayBuffer>(`/settings/widgets/${encodeURIComponent(widgetId)}/actions/download`, {
            apiVersion: crmWidgetsApiVersion,
            responseType: 'arraybuffer',
        })
        .catch((error: unknown) => {
            throw decodeErrorBody(error)
        })
    const bytes = new Uint8Array(response.data ?? new ArrayBuffer(0))

    if (!isZip(bytes)) {
        throw new Error(`Zoho CRM answered the build download of widget ${widgetId} with something other than a zip.`)
    }

    return bytes
}
