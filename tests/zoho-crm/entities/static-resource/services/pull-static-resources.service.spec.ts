import { afterEach, describe, expect, test } from 'bun:test'
import { readdir } from 'node:fs/promises'
import { join } from 'node:path'

import { silentPullProgress } from '@zoho-studio/core'
import { pullStaticResources } from '@zoho-studio/zoho-crm/static-resource'

import { startCrmStub, type CrmStub } from '../../../../support/crm-stub'

let crm: CrmStub | null = null

afterEach(async () => {
    await crm?.stop()
    crm = null
})

function answer(request: Request): Response {
    const url = new URL(request.url)

    if (url.pathname.endsWith('/file.css')) {
        return new Response('body {}')
    }

    return Response.json({
        static_resources: [
            { id: '1', name: 'theme', file_name: 'file.css', source: 'user', uri: `${url.origin}/file.css` },
            { id: '2', name: 'other', file_name: 'other.css', source: 'user', uri: `${url.origin}/other.css` },
        ],
    })
}

describe('pullStaticResources with --id', () => {
    test('writes the metadata and file of that resource only', async () => {
        crm = await startCrmStub(answer)

        const result = await pullStaticResources(silentPullProgress, { id: '1' })

        expect(result.removedPaths).toEqual([])
        expect(await readdir(join(crm.projectPath, 'data/zoho-crm/static-resources/user'))).toEqual(['theme.1'])
        expect(await Bun.file(join(crm.projectPath, 'data/zoho-crm/static-resources/user/theme.1/file.css')).text()).toBe('body {}')
    })

    test('an id Zoho does not know fails', async () => {
        crm = await startCrmStub(answer)

        await expect(pullStaticResources(silentPullProgress, { id: '404' })).rejects.toThrow('static resource with id "404"')
    })
})
