import { crmClient } from '../../../api'

import type { ZohoBlueprintTransition } from '../blueprint.types'

interface BlueprintTransitionsPayload {
    transitions?: ZohoBlueprintTransition[]
}

// Zoho documents no limit on `ids`; a blueprint holds up to 301 transitions, so they go in batches.
const transitionIdsPerRequest = 50

/** Returns the full records of the transitions — owners, criteria, inputs and actions. */
export async function getBlueprintTransitionsRequest(ids: string[]): Promise<ZohoBlueprintTransition[]> {
    const transitions: ZohoBlueprintTransition[] = []

    for (let start = 0; start < ids.length; start += transitionIdsPerRequest) {
        const batch = ids.slice(start, start + transitionIdsPerRequest)
        const { data } = await crmClient.get<BlueprintTransitionsPayload>('/settings/blueprints/transitions', {
            params: { ids: batch.join(',') },
        })

        transitions.push(...(data?.transitions ?? []))
    }

    return transitions
}
