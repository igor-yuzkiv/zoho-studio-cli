import { crmClient } from '../../../api'

import type { ZohoBlueprint } from '../blueprint.types'

interface BlueprintsListPayload {
    blueprints?: ZohoBlueprint[]
    info?: { more_records?: boolean }
}

const blueprintsPerPage = 200
const maxPages = 100

/**
 * Returns every blueprint, of one module when asked. The list carries no states or transitions.
 * Zoho filters by the module's current api_name (`Deals`), although the blueprints it returns may
 * name the module by its legacy one (`Potentials`).
 */
export async function getBlueprintsListRequest(module?: string): Promise<ZohoBlueprint[]> {
    const blueprints: ZohoBlueprint[] = []

    for (let page = 1; page <= maxPages; page += 1) {
        const { data } = await crmClient.get<BlueprintsListPayload>('/settings/blueprints', {
            params: { per_page: blueprintsPerPage, page, module },
        })

        // A 204 answer leaves no payload at all, so an absent list simply means an empty page.
        blueprints.push(...(data?.blueprints ?? []))

        if (!data?.info?.more_records) {
            return blueprints
        }
    }

    throw new Error(`Zoho CRM kept reporting more blueprints after ${maxPages} pages.`)
}
