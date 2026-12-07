import { describeRequestError } from '../../api'

import type { ZohoBlueprint } from './blueprint.types'

export const blueprintTransitionsScope = 'ZohoCRM.settings.transitions.READ'

/**
 * The full transitions need a scope of their own that `ZohoCRM.settings.ALL` does not cover, so a
 * token from before it was added fails here with an ordinary rejection; the fix is a new login.
 */
export function describeBlueprintPullError(error: unknown): string {
    const message = describeRequestError(error)

    return message.includes('OAUTH_SCOPE_MISMATCH')
        ? `${message} — add "${blueprintTransitionsScope}" to auth.scopes in .zoho-studio/settings.json and run "zoho-studio login" again.`
        : message
}

type Identified = { id?: unknown }
type ChartNode = { state?: { id?: unknown } }
type DuringInput = { sequence?: unknown; id?: unknown }

/**
 * Zoho returns the states, transitions, chart parts and transition inputs of a blueprint in a
 * different order on every request, so they are sorted to keep a pull without changes from
 * rewriting the file. Inputs follow their `sequence`, the order the person fills them in.
 */
export function sortBlueprintParts(blueprint: ZohoBlueprint): ZohoBlueprint {
    const sorted: ZohoBlueprint = { ...blueprint }

    for (const key of ['states', 'transitions', 'connections'] as const) {
        const parts = sorted[key]

        if (Array.isArray(parts)) {
            Object.assign(sorted, { [key]: sortByKey(parts as Identified[], (item) => item.id) })
        }
    }

    if (Array.isArray(sorted.transitions)) {
        sorted.transitions = sorted.transitions.map((transition) =>
            Array.isArray(transition.during_inputs)
                ? {
                      ...transition,
                      during_inputs: sortByKey(transition.during_inputs as DuringInput[], (input) => input.sequence ?? input.id),
                  }
                : transition
        )
    }

    const chart = sorted.chart_data as { nodes?: unknown; connections?: unknown } | null | undefined

    if (chart && typeof chart === 'object') {
        sorted.chart_data = {
            ...chart,
            ...(Array.isArray(chart.nodes) ? { nodes: sortByKey(chart.nodes as ChartNode[], (node) => node.state?.id) } : {}),
            ...(Array.isArray(chart.connections)
                ? { connections: sortByKey(chart.connections as Identified[], (connection) => connection.id) }
                : {}),
        }
    }

    return sorted
}

function sortByKey<TItem>(items: TItem[], keyOf: (item: TItem) => unknown): TItem[] {
    return [...items].sort((left, right) => compareKeys(keyOf(left), keyOf(right)))
}

function compareKeys(left: unknown, right: unknown): number {
    if (typeof left === 'number' && typeof right === 'number') {
        return left - right
    }

    return String(left ?? '').localeCompare(String(right ?? ''), 'en', { numeric: true })
}
