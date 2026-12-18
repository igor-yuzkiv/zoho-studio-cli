import { afterEach, describe, expect, test } from 'bun:test'
import { readdir } from 'node:fs/promises'
import { join } from 'node:path'

import { silentPullProgress, writeArtifactJson } from '@zoho-studio/core'
import { pullWebhooks } from '@zoho-studio/zoho-crm/webhook'

import { startCrmStub, type CrmStub } from '../../../../support/crm-stub'

let crm: CrmStub | null = null

afterEach(async () => {
    await crm?.stop()
    crm = null
})

const webhook = { id: '3', name: 'Notify', url: 'https://example.com' }
const folder = () => join(crm!.projectPath, 'data/zoho-crm/webhooks')

describe('pullWebhooks with --id', () => {
    test('writes only the webhook with that id', async () => {
        crm = await startCrmStub(() => Response.json({ webhooks: [webhook] }))
        await writeArtifactJson(crm.projectPath, ['zoho-crm', 'webhooks', 'Other.json'], { id: '9', name: 'Other' })

        const result = await pullWebhooks(silentPullProgress, { id: '3' })

        expect(result.removedPaths).toEqual([])
        expect((await readdir(folder())).sort()).toEqual(['Notify.json', 'Other.json'])
    })

    test('an id Zoho does not know fails without writing', async () => {
        crm = await startCrmStub(() => new Response(null, { status: 204 }))

        await expect(pullWebhooks(silentPullProgress, { id: '404' })).rejects.toThrow('webhook with id "404"')
        expect(await readdir(folder()).catch(() => [])).toEqual([])
    })
})
