import { crmClient } from '../../../api'

import type { ZohoBlueprint } from '../blueprint.types'

interface BlueprintPayload {
    blueprints?: ZohoBlueprint[]
}

/** Returns one blueprint with its states, chart and transitions — the transitions only in brief. */
export async function getBlueprintRequest(id: string): Promise<ZohoBlueprint> {
    const { data } = await crmClient.get<BlueprintPayload>(`/settings/blueprints/${id}`, {
        params: { include: 'state,transition' },
    })
    const blueprint = data?.blueprints?.[0]

    if (!blueprint) {
        throw new Error(`Zoho CRM returned no blueprint for id "${id}".`)
    }

    return blueprint
}
