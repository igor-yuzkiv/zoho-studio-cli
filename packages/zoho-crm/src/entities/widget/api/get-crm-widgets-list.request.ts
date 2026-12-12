import { crmClient } from '../../../api'

import type { CrmWidget } from '../widget.types'

interface CrmWidgetsListPayload {
    crm_widgets?: CrmWidget[]
}

/**
 * The version is fixed: v8 answers the same endpoint in a poorer shape, without `start_url`,
 * `version` and `associated_places`. See zoho-findings/ua/services/crm/widgets-list-undocumented.md.
 */
export const crmWidgetsApiVersion = 'v7'

/** Every widget of the organization, its own and those of installed extensions; Zoho returns them in one answer. */
export async function getCrmWidgetsListRequest(): Promise<CrmWidget[]> {
    const { data } = await crmClient.get<CrmWidgetsListPayload>('/settings/widgets', { apiVersion: crmWidgetsApiVersion })

    // A 204 answer leaves no payload at all.
    return data?.crm_widgets ?? []
}
