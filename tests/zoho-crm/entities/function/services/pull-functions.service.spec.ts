import { afterEach, describe, expect, test } from 'bun:test'
import { readdir } from 'node:fs/promises'
import { join } from 'node:path'

import { silentPullProgress, writeArtifactJson } from '@zoho-studio/core'
import { pullFunctions } from '@zoho-studio/zoho-crm/function'

import { startCrmStub, type CrmStub } from '../../../../support/crm-stub'

let crm: CrmStub | null = null

afterEach(async () => {
    await crm?.stop()
    crm = null
})

const functions = [
    { id: '1', name: 'first', api_name: 'first' },
    { id: '2', name: 'second', api_name: 'second' },
]

function answer(request: Request): Response {
    const { pathname } = new URL(request.url)

    return pathname.endsWith('/code') ? new Response('info "hi";') : Response.json({ functions, info: {} })
}

describe('pullFunctions with --id', () => {
    test('writes the metadata and code of that function only', async () => {
        crm = await startCrmStub(answer)
        await writeArtifactJson(crm.projectPath, ['zoho-crm', 'functions', 'old', 'old.metadata.json'], { id: '9', name: 'old' })

        const result = await pullFunctions(silentPullProgress, { id: '2' })

        expect(result.removedPaths).toEqual([])
        expect((await readdir(join(crm.projectPath, 'data/zoho-crm/functions'))).sort()).toEqual(['old', 'second'])
        expect(await Bun.file(join(crm.projectPath, 'data/zoho-crm/functions/second/second.metadata.json')).json()).toEqual(functions[1])
    })

    test('an id Zoho does not know fails without writing', async () => {
        crm = await startCrmStub(answer)

        await expect(pullFunctions(silentPullProgress, { id: '404' })).rejects.toThrow('function with id "404"')
        expect(await readdir(join(crm.projectPath, 'data/zoho-crm/functions')).catch(() => [])).toEqual([])
    })
})
