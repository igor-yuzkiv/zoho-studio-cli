import { afterEach, describe, expect, test } from 'bun:test'

import { getBlueprintTransitionsRequest } from '@zoho-studio/zoho-crm/blueprint'

import { startCrmStub, type CrmStub } from '../../../../support/crm-stub'

let crm: CrmStub | null = null
let requestedIds: string[][] = []

afterEach(async () => {
    await crm?.stop()
    crm = null
    requestedIds = []
})

describe('getBlueprintTransitionsRequest', () => {
    test('asks for the ids in batches of 50 and joins the answers', async () => {
        crm = await startCrmStub((request) => {
            const ids = new URL(request.url).searchParams.get('ids')?.split(',') ?? []
            requestedIds.push(ids)

            return Response.json({ transitions: ids.map((id) => ({ id, name: `Transition ${id}` })) })
        })
        const ids = Array.from({ length: 120 }, (_, index) => String(index + 1))

        const transitions = await getBlueprintTransitionsRequest(ids)

        expect(requestedIds.map((batch) => batch.length)).toEqual([50, 50, 20])
        expect(transitions.map((transition) => transition.id)).toEqual(ids)
    })

    test('sends no request without ids', async () => {
        crm = await startCrmStub((request) => {
            requestedIds.push([request.url])

            return Response.json({ transitions: [] })
        })

        expect(await getBlueprintTransitionsRequest([])).toEqual([])
        expect(requestedIds).toEqual([])
    })
})
