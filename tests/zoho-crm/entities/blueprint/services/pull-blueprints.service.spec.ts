import { afterEach, describe, expect, test } from 'bun:test'
import { readdir } from 'node:fs/promises'
import { join } from 'node:path'

import { silentPullProgress, writeArtifactJson } from '@zoho-studio/core'
import { pullBlueprints } from '@zoho-studio/zoho-crm/blueprint'

import { startCrmStub, type CrmStub } from '../../../../support/crm-stub'

let crm: CrmStub | null = null

afterEach(async () => {
    await crm?.stop()
    crm = null
})

const dealsModule = { api_name: 'Potentials', id: '49' }

const blueprintSummary = { id: '10', name: 'Sales Process', module: dealsModule, status: 'Active' }

const blueprintDetails = {
    ...blueprintSummary,
    states: [{ id: 's1', name: 'Qualification' }],
    chart_data: { nodes: [] },
    connections: [],
    transitions: [{ id: 't1', name: 'Qualify' }],
}

const fullTransition = {
    id: 't1',
    name: 'Qualify',
    owners: [{ type: 'record_owner' }],
    criteria: null,
    during_inputs: [{ type: 'field', field: { api_name: 'Amount' } }],
    actions: null,
}

type Overrides = {
    blueprints?: unknown[]
    details?: (id: string) => Response
    transitions?: () => Response
}

function answerAs(overrides: Overrides = {}) {
    return (request: Request): Response => {
        const { pathname } = new URL(request.url)

        if (pathname.endsWith('/settings/modules')) {
            return Response.json({ modules: [{ id: '49', api_name: 'Deals', module_name: 'Potentials' }] })
        }

        const singleTransition = pathname.match(/\/settings\/blueprints\/transitions\/(\w+)$/)

        if (singleTransition) {
            return Response.json({ transitions: [{ ...fullTransition, criteria: { group_operator: 'and', group: [] } }] })
        }

        if (pathname.endsWith('/settings/blueprints/transitions')) {
            return overrides.transitions?.() ?? Response.json({ transitions: [fullTransition] })
        }

        const detailMatch = pathname.match(/\/settings\/blueprints\/(\w+)$/)

        if (detailMatch) {
            return overrides.details?.(detailMatch[1]!) ?? Response.json({ blueprints: [blueprintDetails] })
        }

        return Response.json({ blueprints: overrides.blueprints ?? [blueprintSummary], info: {} })
    }
}

const blueprintPath = ['zoho-crm', 'blueprints', 'Sales Process.json']

function readArtifactJson(projectPath: string, segments: string[]): Promise<unknown> {
    return Bun.file(join(projectPath, 'data', ...segments)).json()
}

describe('pullBlueprints', () => {
    test('saves each blueprint with its states and full transitions', async () => {
        crm = await startCrmStub(answerAs())

        const result = await pullBlueprints({}, silentPullProgress)

        expect(result.failures).toHaveLength(0)
        expect(await readArtifactJson(crm.projectPath, blueprintPath)).toEqual({
            ...blueprintDetails,
            transitions: [fullTransition],
        })
    })

    test('saves the transitions in a fixed order whatever order Zoho returns them in', async () => {
        const secondTransition = { id: 't2', name: 'Close', owners: [] }
        crm = await startCrmStub(
            answerAs({
                details: () =>
                    Response.json({
                        blueprints: [{ ...blueprintDetails, transitions: [{ id: 't2' }, { id: 't1' }] }],
                    }),
                transitions: () => Response.json({ transitions: [secondTransition, fullTransition] }),
            })
        )

        await pullBlueprints({}, silentPullProgress)

        const saved = (await readArtifactJson(crm.projectPath, blueprintPath)) as { transitions: { id: string }[] }
        expect(saved.transitions.map((transition) => transition.id)).toEqual(['t1', 't2'])
    })

    test('a second pull without changes leaves the file as it was', async () => {
        crm = await startCrmStub(answerAs())
        await pullBlueprints({}, silentPullProgress)
        const file = Bun.file(join(crm.projectPath, 'data', ...blueprintPath))
        const before = await file.text()

        const result = await pullBlueprints({}, silentPullProgress)

        expect(result.removedPaths).toEqual([])
        expect(await file.text()).toBe(before)
    })

    test('moves a blueprint Zoho no longer has out of the folder', async () => {
        crm = await startCrmStub(answerAs())
        await writeArtifactJson(crm.projectPath, ['zoho-crm', 'blueprints', 'Old.json'], {
            id: '9',
            name: 'Old',
            module: { api_name: 'Leads', id: '43' },
        })

        const result = await pullBlueprints({}, silentPullProgress)

        expect(result.removedPaths).toHaveLength(1)
        expect(result.removedPaths[0]).toMatch(/zoho-crm\/blueprints\/Old\.json$/)
    })

    test('with --module removes only that module’s blueprints, matched by module id', async () => {
        crm = await startCrmStub(answerAs({ blueprints: [] }))
        await writeArtifactJson(crm.projectPath, ['zoho-crm', 'blueprints', 'Old Deals.json'], {
            id: '9',
            name: 'Old Deals',
            module: dealsModule,
        })
        await writeArtifactJson(crm.projectPath, ['zoho-crm', 'blueprints', 'Leads.json'], {
            id: '8',
            name: 'Leads',
            module: { api_name: 'Leads', id: '43' },
        })

        const result = await pullBlueprints({ module: 'Deals' }, silentPullProgress)

        expect(result.removedPaths).toHaveLength(1)
        expect(result.removedPaths[0]).toMatch(/Old Deals\.json$/)
        expect(await readdir(join(crm.projectPath, 'data/zoho-crm/blueprints'))).toEqual(['Leads.json'])
    })

    test('a failed blueprint keeps its old file and is reported', async () => {
        crm = await startCrmStub(answerAs({ details: () => new Response('boom', { status: 500 }) }))
        await writeArtifactJson(crm.projectPath, blueprintPath, { id: '10', name: 'Sales Process', old: true })

        const result = await pullBlueprints({}, silentPullProgress)

        expect(result.failures).toHaveLength(1)
        expect(result.summary.join('\n')).toContain('Sales Process')
        expect(await readArtifactJson(crm.projectPath, blueprintPath)).toMatchObject({ old: true })
    })

    test('names the missing scope when Zoho rejects the transitions request', async () => {
        crm = await startCrmStub(
            answerAs({
                transitions: () =>
                    Response.json(
                        { code: 'OAUTH_SCOPE_MISMATCH', message: 'invalid oauth scope to access this URL', status: 'error' },
                        { status: 401 }
                    ),
            })
        )

        const result = await pullBlueprints({}, silentPullProgress)

        expect(result.failures).toHaveLength(1)
        expect(result.summary.join('\n')).toContain('ZohoCRM.settings.transitions.READ')
    })
})

describe('pullBlueprints with --id', () => {
    test('saves the blueprint with each transition fetched on its own, criteria included', async () => {
        const paths: string[] = []
        const answer = answerAs()
        crm = await startCrmStub((request) => {
            paths.push(new URL(request.url).pathname)
            return answer(request)
        })

        const result = await pullBlueprints({ id: '10' }, silentPullProgress)

        expect(result.failures).toHaveLength(0)
        const saved = (await readArtifactJson(crm.projectPath, blueprintPath)) as { transitions: { criteria: unknown }[] }
        expect(saved.transitions[0]!.criteria).toEqual({ group_operator: 'and', group: [] })
        expect(paths.filter((path) => path.includes('/transitions'))).toEqual([expect.stringMatching(/\/transitions\/t1$/)])
    })

    test('keeps the existing file name of the record and leaves the other files untouched', async () => {
        crm = await startCrmStub(answerAs())
        await writeArtifactJson(crm.projectPath, ['zoho-crm', 'blueprints', 'Renamed.json'], { id: '10', name: 'Old' })
        await writeArtifactJson(crm.projectPath, ['zoho-crm', 'blueprints', 'Other.json'], { id: '99', name: 'Other' })
        const otherBefore = await Bun.file(join(crm.projectPath, 'data', 'zoho-crm', 'blueprints', 'Other.json')).text()

        await pullBlueprints({ id: '10' }, silentPullProgress)

        expect((await readdir(join(crm.projectPath, 'data', 'zoho-crm', 'blueprints'))).sort()).toEqual(['Other.json', 'Renamed.json'])
        expect(await readArtifactJson(crm.projectPath, ['zoho-crm', 'blueprints', 'Renamed.json'])).toMatchObject({ name: 'Sales Process' })
        expect(await Bun.file(join(crm.projectPath, 'data', 'zoho-crm', 'blueprints', 'Other.json')).text()).toBe(otherBefore)
    })

    test('refuses --id together with --module before any request', async () => {
        crm = await startCrmStub(answerAs())

        await expect(pullBlueprints({ id: '10', module: 'Deals' }, silentPullProgress)).rejects.toThrow('either --id or --module')
        expect(crm.requests).toHaveLength(0)
    })

    test('an id Zoho does not know fails and leaves the files as they were', async () => {
        crm = await startCrmStub(answerAs({ details: () => Response.json({ code: 'INVALID_DATA' }, { status: 400 }) }))
        await writeArtifactJson(crm.projectPath, ['zoho-crm', 'blueprints', 'Sales Process.json'], { id: '10', name: 'Kept' })

        await expect(pullBlueprints({ id: '404' }, silentPullProgress)).rejects.toThrow('blueprint with id "404"')
        expect(await readArtifactJson(crm.projectPath, blueprintPath)).toEqual({ id: '10', name: 'Kept' })
    })
})
