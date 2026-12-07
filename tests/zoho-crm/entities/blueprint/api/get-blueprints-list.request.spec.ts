import { afterEach, describe, expect, test } from 'bun:test'

import { getBlueprintsListRequest } from '@zoho-studio/zoho-crm/blueprint'

import { startCrmStub, type CrmStub } from '../../../../support/crm-stub'

let crm: CrmStub | null = null
let requestedUrls: URL[] = []

afterEach(async () => {
    await crm?.stop()
    crm = null
    requestedUrls = []
})

describe('getBlueprintsListRequest', () => {
    test('follows the pages and passes the module', async () => {
        crm = await startCrmStub((request) => {
            const url = new URL(request.url)
            requestedUrls.push(url)
            const page = Number(url.searchParams.get('page'))

            return Response.json({
                blueprints: [{ id: String(page), name: `Blueprint ${page}` }],
                info: { more_records: page < 2 },
            })
        })

        const blueprints = await getBlueprintsListRequest('Deals')

        expect(blueprints.map((blueprint) => blueprint.id)).toEqual(['1', '2'])
        expect(requestedUrls.map((url) => url.pathname)).toEqual([
            '/crm/v8/settings/blueprints',
            '/crm/v8/settings/blueprints',
        ])
        expect(requestedUrls.every((url) => url.searchParams.get('module') === 'Deals')).toBe(true)
    })

    test('reads an empty 204 answer as no blueprints', async () => {
        crm = await startCrmStub(() => new Response(null, { status: 204 }))

        expect(await getBlueprintsListRequest()).toEqual([])
    })
})
