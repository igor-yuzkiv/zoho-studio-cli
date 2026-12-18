import { afterEach, describe, expect, test } from 'bun:test'
import { readdir } from 'node:fs/promises'
import { join } from 'node:path'

import { silentPullProgress, writeArtifactJson } from '@zoho-studio/core'
import { pullProfiles } from '@zoho-studio/zoho-crm/profile'

import { startCrmStub, type CrmStub } from '../../../../support/crm-stub'

let crm: CrmStub | null = null

afterEach(async () => {
    await crm?.stop()
    crm = null
})

const profiles = [
    { id: '1', name: 'Administrator', api_name: 'Administrator' },
    { id: '2', name: 'Standard', api_name: 'Standard' },
]

describe('pullProfiles with --id', () => {
    test('writes only that profile, named by its api name', async () => {
        crm = await startCrmStub(() => Response.json({ profiles }))
        await writeArtifactJson(crm.projectPath, ['zoho-crm', 'profiles', 'Gone.json'], { id: '9' })

        const result = await pullProfiles(silentPullProgress, { id: '2' })

        expect(result.removedPaths).toEqual([])
        expect((await readdir(join(crm.projectPath, 'data/zoho-crm/profiles'))).sort()).toEqual(['Gone.json', 'Standard.json'])
    })

    test('an id Zoho does not know fails', async () => {
        crm = await startCrmStub(() => Response.json({ profiles }))

        await expect(pullProfiles(silentPullProgress, { id: '404' })).rejects.toThrow('profile with id "404"')
    })
})
