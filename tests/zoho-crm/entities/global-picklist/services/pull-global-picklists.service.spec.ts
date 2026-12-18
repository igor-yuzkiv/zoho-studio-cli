import { afterEach, describe, expect, test } from 'bun:test'
import { readdir } from 'node:fs/promises'
import { join } from 'node:path'

import { silentPullProgress, writeArtifactJson } from '@zoho-studio/core'
import { pullGlobalPicklists } from '@zoho-studio/zoho-crm/global-picklist'

import { startCrmStub, type CrmStub } from '../../../../support/crm-stub'

let crm: CrmStub | null = null

afterEach(async () => {
    await crm?.stop()
    crm = null
})

const picklist = { id: '5', api_name: 'Regions', display_label: 'Regions', pick_list_values: [] }

describe('pullGlobalPicklists with --id', () => {
    test('writes only that picklist, named by its api name', async () => {
        crm = await startCrmStub(() => Response.json({ global_picklists: [picklist] }))
        await writeArtifactJson(crm.projectPath, ['zoho-crm', 'global-picklists', 'Other.json'], { id: '9' })

        const result = await pullGlobalPicklists(silentPullProgress, { id: '5' })

        expect(result.removedPaths).toEqual([])
        expect((await readdir(join(crm.projectPath, 'data/zoho-crm/global-picklists'))).sort()).toEqual(['Other.json', 'Regions.json'])
    })

    test('an id Zoho does not know fails', async () => {
        crm = await startCrmStub(() => new Response(null, { status: 204 }))

        await expect(pullGlobalPicklists(silentPullProgress, { id: '404' })).rejects.toThrow('global picklist with id "404"')
    })
})
