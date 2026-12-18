import { crmClient } from '../../../api'

import type { ZohoBlueprintTransition } from '../blueprint.types'

interface BlueprintTransitionPayload {
    transitions?: ZohoBlueprintTransition[]
}

/**
 * Returns the full record of one transition. Unlike the batch request, it carries the before
 * criteria and the conditions of the during inputs: see
 * zoho-findings/ua/services/crm/blueprint-batch-transitions-without-criteria.md.
 */
export async function getBlueprintTransitionRequest(id: string): Promise<ZohoBlueprintTransition> {
    const { data } = await crmClient.get<BlueprintTransitionPayload>(`/settings/blueprints/transitions/${id}`)
    const transition = data?.transitions?.[0]

    if (!transition) {
        throw new Error(`Zoho CRM returned no transition for id "${id}".`)
    }

    return transition
}
