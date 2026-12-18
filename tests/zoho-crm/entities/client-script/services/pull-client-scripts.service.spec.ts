import { afterEach, describe, expect, test } from 'bun:test'
import { readdir } from 'node:fs/promises'
import { join } from 'node:path'

import { silentPullProgress, writeArtifactJson } from '@zoho-studio/core'
import { pullClientScripts } from '@zoho-studio/zoho-crm/client-script'

import { startCrmStub, type CrmStub } from '../../../../support/crm-stub'

let crm: CrmStub | null = null

afterEach(async () => {
    await crm?.stop()
    crm = null
})

const pages = [
    { id: 'p1', definition: 'standard', selectors: { module: { api_name: 'Leads', display_label: 'Leads' }, page: 'create' } },
    { id: 'p2', definition: 'standard', selectors: { module: { api_name: 'Deals', display_label: 'Deals' }, page: 'detail' } },
]

function answer(request: Request): Response {
    const url = new URL(request.url)

    if (url.pathname.endsWith('/source.js')) {
        return new Response('console.log("hi")')
    }

    if (url.pathname.endsWith('/settings/client_script_pages')) {
        return Response.json({ client_script_pages: pages })
    }

    const pageId = url.searchParams.get('client_script_page_id')

    return Response.json({
        client_scripts: pageId === 'p2' ? [{ id: 's7', name: 'Check', hosting: { url: `${url.origin}/source.js` } }] : [],
    })
}

describe('pullClientScripts with --id', () => {
    test('walks the pages to the script and writes its metadata and source only', async () => {
        crm = await startCrmStub(answer)
        await writeArtifactJson(crm.projectPath, ['zoho-crm', 'client-scripts', 'Leads', 'old', 'page.json'], { id: 'old' })

        const result = await pullClientScripts(silentPullProgress, { id: 's7' })

        expect(result.removedPaths).toEqual([])
        expect((await readdir(join(crm.projectPath, 'data/zoho-crm/client-scripts'))).sort()).toEqual(['Deals', 'Leads'])
        const files = await readdir(join(crm.projectPath, 'data/zoho-crm/client-scripts/Deals'), { recursive: true })
        expect(files.filter((file) => file.endsWith('.js'))).toHaveLength(1)
    })

    test('an id no page holds fails without writing', async () => {
        crm = await startCrmStub(answer)

        await expect(pullClientScripts(silentPullProgress, { id: '404' })).rejects.toThrow('client script with id "404"')
        expect(await readdir(join(crm.projectPath, 'data/zoho-crm/client-scripts')).catch(() => [])).toEqual([])
    })
})
