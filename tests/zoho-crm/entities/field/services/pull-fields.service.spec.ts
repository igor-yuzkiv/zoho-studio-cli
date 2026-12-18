import { afterEach, describe, expect, test } from 'bun:test'
import { mkdir, readdir } from 'node:fs/promises'
import { join } from 'node:path'

import { silentPullProgress, writeArtifactJson } from '@zoho-studio/core'
import { pullFields } from '@zoho-studio/zoho-crm/field'

import { startCrmStub, type CrmStub } from '../../../../support/crm-stub'

let crm: CrmStub | null = null

afterEach(async () => {
    await crm?.stop()
    crm = null
})

const fields = [
    { id: '1', api_name: 'Email' },
    { id: '2', api_name: 'Phone' },
]
const fieldsPath = () => join(crm!.projectPath, 'data/zoho-crm/modules/Leads/fields')

describe('pullFields with --id', () => {
    test('writes only that field of the module', async () => {
        crm = await startCrmStub(() => Response.json({ fields, info: {} }))
        await writeArtifactJson(crm.projectPath, ['zoho-crm', 'modules', 'Leads', 'fields', 'Old.json'], { id: '9' })

        const result = await pullFields({ module: 'Leads', id: '2' }, silentPullProgress)

        expect(result.removedPaths).toEqual([])
        expect((await readdir(fieldsPath())).sort()).toEqual(['Old.json', 'Phone.json'])
    })

    test('--id without --module is refused before any request', async () => {
        crm = await startCrmStub(() => Response.json({}))

        await expect(pullFields({ id: '2' }, silentPullProgress)).rejects.toThrow('--id needs --module')
        expect(crm.requests).toHaveLength(0)
    })

    test('an id the module does not have fails without writing', async () => {
        crm = await startCrmStub(() => Response.json({ fields, info: {} }))
        await mkdir(join(crm.projectPath, 'data/zoho-crm/modules/Leads'), { recursive: true })

        await expect(pullFields({ module: 'Leads', id: '404' }, silentPullProgress)).rejects.toThrow('has no field with this id')
        expect(await readdir(fieldsPath()).catch(() => [])).toEqual([])
    })
})
