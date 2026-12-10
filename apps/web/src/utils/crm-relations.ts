import type { JsonBundle } from '@cli/commands/browser/browser.types'
import type { RouteLocationRaw } from 'vue-router'

import type { WorkflowAction, WorkflowRule } from '@web/views/crm/crm.types'

import { bundleEntries, type BundleEntry } from './bundle.utils'

export type RelationLink = { label: string; hint?: string; to: RouteLocationRaw | null }

export type Relation = { title: string; links: RelationLink[]; empty: string }

/** A workflow action file; a function action names the function it runs. */
export type WorkflowActionRecord = {
    id?: string
    name?: string
    function?: { api_name?: string; id?: string } | null
    [key: string]: unknown
}

const artifactRoute = (group: string, path: string): RouteLocationRaw => ({
    name: 'group',
    params: { area: 'crm', group },
    query: { path },
})

/** Every action a rule runs, instant and scheduled, as the rule names them. */
export function actionsOfRule(rule: WorkflowRule): WorkflowAction[] {
    return (rule.conditions ?? []).flatMap((condition) => [
        ...(condition.instant_actions?.actions ?? []),
        ...(condition.scheduled_actions ?? []).flatMap((scheduled) => scheduled.actions ?? []),
    ])
}

/** The action's type is the folder it was pulled into, e.g. `field-updates`. */
export function actionTypeOfPath(path: string): string {
    return path.split('/')[2] ?? ''
}

function sameAction(reference: WorkflowAction, entry: BundleEntry<WorkflowActionRecord>): boolean {
    if (reference.id && entry.value.id) return reference.id === entry.value.id
    return reference.name === entry.value.name && reference.type.replace(/_/g, '-') === actionTypeOfPath(entry.path)
}

/** Rule → its actions, each linked to the pulled action when it was pulled. */
export function ruleActionsRelation(rule: WorkflowRule, actionsBundle: JsonBundle | null): Relation {
    const actions = bundleEntries<WorkflowActionRecord>(actionsBundle)

    return {
        title: 'Actions',
        empty: 'This rule runs no actions.',
        links: actionsOfRule(rule).map((reference) => {
            const pulled = actions.find((entry) => sameAction(reference, entry))
            return {
                label: reference.name,
                hint: reference.type.replace(/_/g, ' '),
                to: pulled ? artifactRoute('workflow-actions', pulled.path) : null,
            }
        }),
    }
}

/** Action → the rules that run it. */
export function actionRulesRelation(
    action: BundleEntry<WorkflowActionRecord>,
    rulesBundle: JsonBundle | null
): Relation {
    return {
        title: 'Used in rules',
        empty: 'No pulled rule runs this action.',
        links: bundleEntries<WorkflowRule>(rulesBundle)
            .filter((rule) => actionsOfRule(rule.value).some((reference) => sameAction(reference, action)))
            .map((rule) => ({
                label: rule.value.name,
                hint: rule.value.module?.api_name,
                to: artifactRoute('workflows', rule.path),
            })),
    }
}

function runsFunction(action: WorkflowActionRecord, functionId: string, functionApiName: string): boolean {
    return action.function?.id === functionId || action.function?.api_name === functionApiName
}

/** Function → the workflow function actions that run it and the rules behind them. */
export function functionCallersRelations(
    target: { id: string; api_name: string },
    actionsBundle: JsonBundle | null,
    rulesBundle: JsonBundle | null
): Relation[] {
    const callers = bundleEntries<WorkflowActionRecord>(actionsBundle).filter((entry) =>
        runsFunction(entry.value, target.id, target.api_name)
    )
    const rules = callers.flatMap((caller) => actionRulesRelation(caller, rulesBundle).links)

    return [
        {
            title: 'Used by actions',
            empty: 'No pulled workflow action runs this function.',
            links: callers.map((caller) => ({
                label: caller.value.name ?? caller.fileName,
                to: artifactRoute('workflow-actions', caller.path),
            })),
        },
        {
            title: 'Used by rules',
            empty: 'No pulled rule runs it.',
            links: rules.filter(
                (link, index) =>
                    rules.findIndex((other) => JSON.stringify(other.to) === JSON.stringify(link.to)) === index
            ),
        },
    ]
}

/** Function action → the function it runs, linked when it was pulled. */
export function actionFunctionRelation(
    action: WorkflowActionRecord,
    functionsBundle: JsonBundle | null
): Relation | null {
    if (!action.function) return null

    const target = bundleEntries<{ id?: string; api_name?: string; name?: string }>(
        functionsBundle,
        '.metadata.json'
    ).find((entry) => entry.value.id === action.function?.id || entry.value.api_name === action.function?.api_name)

    return {
        title: 'Runs function',
        empty: 'The function is not pulled.',
        links: [
            {
                label: target?.value.name ?? action.function.api_name ?? action.function.id ?? 'function',
                to: target ? artifactRoute('functions', target.path) : null,
            },
        ],
    }
}
