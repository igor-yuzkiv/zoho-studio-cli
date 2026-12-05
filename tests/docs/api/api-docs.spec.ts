import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import {
    apiDocsFormatVersion,
    buildApiDocs,
    findApiDocsService,
    findApiOperations,
    listApiOperations,
    resolveApiDocsDataPath,
    searchApiOperations,
    summarizeApiDocs,
} from '@zoho-studio/docs'

import { createApiSpecsHome, createBuiltApiDocsHome, removeApiSpecsHome } from '../../support/api-docs'

let home: string
let docsPath: string

afterEach(async () => {
    await removeApiSpecsHome(home)
})

describe('buildApiDocs', () => {
    beforeEach(async () => {
        ;({ home, docsPath } = await createApiSpecsHome())
    })

    test('builds the data once, and again only when a spec file changes', async () => {
        const workdrive = findApiDocsService('workdrive')!

        expect(await buildApiDocs(workdrive, docsPath)).toBe('built')
        expect(await buildApiDocs(workdrive, docsPath)).toBe('current')

        await writeFile(join(docsPath, 'zohoworkdrive-oas/v1.0/files.json'), JSON.stringify({ paths: { '/x': { get: { operationId: 'Other' } } } }))

        expect(await buildApiDocs(workdrive, docsPath)).toBe('built')
        expect((await searchApiOperations(['other'], { docsPath })).map((entry) => entry.operationId)).toEqual(['Other'])
    })

    test('builds again when the data has another format version', async () => {
        const desk = findApiDocsService('desk')!
        await buildApiDocs(desk, docsPath)
        const dataPath = resolveApiDocsDataPath(desk, docsPath)
        await writeFile(dataPath, JSON.stringify({ ...(await Bun.file(dataPath).json()), formatVersion: apiDocsFormatVersion - 1 }))

        expect(await buildApiDocs(desk, docsPath)).toBe('built')
    })

    test('skips files under operations/ and examples/ of the CRM spec', async () => {
        await buildApiDocs(findApiDocsService('crm')!, docsPath)

        expect((await searchApiOperations([''], { docsPath, service: 'crm' })).map((entry) => entry.file)).toEqual(['fields/fields.yaml'])
    })

    test('fails and keeps the previous data when the spec folder is gone or holds no operations', async () => {
        const workdrive = findApiDocsService('workdrive')!
        await buildApiDocs(workdrive, docsPath)
        const specFolder = join(docsPath, 'zohoworkdrive-oas/v1.0')

        await rm(specFolder, { recursive: true })
        await expect(buildApiDocs(workdrive, docsPath)).rejects.toThrow()

        await mkdir(specFolder)
        await writeFile(join(specFolder, 'empty.json'), JSON.stringify({ paths: {} }))
        await expect(buildApiDocs(workdrive, docsPath)).rejects.toThrow('No operations found')
        expect((await listApiOperations('workdrive', { docsPath })).length).toBeGreaterThan(0)
    })
})

describe('searchApiOperations', () => {
    beforeEach(async () => {
        ;({ home, docsPath } = await createBuiltApiDocsHome())
    })

    test('finds operations holding every word across the services, with scopes', async () => {
        expect(await searchApiOperations(['create', 'folder'], { docsPath })).toEqual([
            {
                service: 'workdrive',
                operationId: 'Create_Folder',
                method: 'POST',
                path: '/api/v1/files',
                scopes: ['WorkDrive.files.CREATE'],
                summary: 'Create Folder',
                file: 'files.json',
            },
        ])
        expect((await searchApiOperations(['create'], { docsPath })).map((entry) => `${entry.service} ${entry.operationId}`).sort()).toEqual([
            'books create_invoice',
            'crm createFields',
            'desk createTicket',
            'inventory create_invoice',
            'workdrive Create_Folder',
        ])
    })

    test('ranks an operation whose id holds the words above one whose summary does', async () => {
        await writeFile(
            join(docsPath, 'zohodesk-oas/v1.0/Bug.json'),
            JSON.stringify({ paths: { '/api/v1/tickets/{id}/bug': { post: { operationId: 'addBug', summary: 'Create and link a bug to a ticket' } } } })
        )
        await buildApiDocs(findApiDocsService('desk')!, docsPath)

        expect((await searchApiOperations(['create', 'ticket'], { docsPath, service: 'desk' })).map((entry) => entry.operationId)).toEqual(['createTicket', 'addBug'])
    })

    test('reads only the built data: a spec changed after setup is not seen until the next build', async () => {
        await writeFile(join(docsPath, 'zohoworkdrive-oas/v1.0/files.json'), JSON.stringify({ paths: { '/x': { get: { operationId: 'Other' } } } }))

        expect(await searchApiOperations(['other'], { docsPath })).toEqual([])
    })

    test('names "bun run setup" when the data of a service is missing or of another format, and rejects an unknown service', async () => {
        await rm(resolveApiDocsDataPath(findApiDocsService('books')!, docsPath))
        await expect(searchApiOperations(['x'], { docsPath, service: 'books' })).rejects.toThrow('run "bun run setup"')

        const desk = findApiDocsService('desk')!
        const dataPath = resolveApiDocsDataPath(desk, docsPath)
        await writeFile(dataPath, JSON.stringify({ ...(await Bun.file(dataPath).json()), formatVersion: apiDocsFormatVersion + 1 }))
        await expect(searchApiOperations(['x'], { docsPath, service: 'desk' })).rejects.toThrow('run "bun run setup"')

        await expect(searchApiOperations(['x'], { docsPath, service: 'projects' })).rejects.toThrow('Unknown service "projects"')
    })
})

describe('listing for the browser', () => {
    beforeEach(async () => {
        ;({ home, docsPath } = await createBuiltApiDocsHome())
    })

    test('summarizes every service: whether its docs are built and how many operations they hold', async () => {
        await rm(resolveApiDocsDataPath(findApiDocsService('books')!, docsPath))

        expect(await summarizeApiDocs(docsPath)).toEqual([
            { name: 'crm', title: 'Zoho CRM', built: true, operationCount: 1 },
            { name: 'desk', title: 'Zoho Desk', built: true, operationCount: 1 },
            { name: 'workdrive', title: 'Zoho WorkDrive', built: true, operationCount: 1 },
            { name: 'books', title: 'Zoho Books', built: false, operationCount: 0 },
            { name: 'inventory', title: 'Zoho Inventory', built: true, operationCount: 1 },
        ])
    })

    test('lists every operation of a service, and searches past the limit of 10 when asked', async () => {
        expect((await listApiOperations('desk', { docsPath })).map((entry) => entry.operationId)).toEqual(['createTicket'])

        const operations = Object.fromEntries(Array.from({ length: 12 }, (_, index) => [`/files/${index}`, { get: { operationId: `Get_File_${index}` } }]))
        await writeFile(join(docsPath, 'zohoworkdrive-oas/v1.0/files.json'), JSON.stringify({ paths: operations }))
        await buildApiDocs(findApiDocsService('workdrive')!, docsPath)

        expect(await searchApiOperations(['file'], { docsPath })).toHaveLength(10)
        expect(await searchApiOperations(['file'], { docsPath, limit: 50 })).toHaveLength(12)
        expect(await listApiOperations('workdrive', { docsPath })).toHaveLength(12)
    })
})

describe('the card of an operation', () => {
    beforeEach(async () => {
        ;({ home, docsPath } = await createBuiltApiDocsHome())
    })

    async function cardOf(operationId: string) {
        const [card] = await findApiOperations(operationId, { docsPath })
        return card!
    }

    test('CRM: parameters, the body two levels deep with required fields and enums, codes from example values, the markdown path', async () => {
        const card = await cardOf('createFields')

        expect(card.parameters).toEqual([{ name: 'module', in: 'query', required: true, description: 'The API name of the module.' }])
        expect(card.body[0]!.fields).toEqual([
            {
                name: 'fields',
                type: 'array of object',
                required: true,
                description: '',
                fields: [
                    { name: 'data_type', type: 'string', required: false, description: '', enum: ['text', 'date'], fields: [] },
                    { name: 'parent', type: 'object', required: false, description: '', fields: [] },
                ],
            },
        ])
        expect(card.responses).toEqual([{ status: '400', description: 'Invalid data.', codes: ['NOT_SUPPORTED'] }])
        expect(card.markdownPath).toEndWith('fields/operations/createFields/operation.md')
    })

    test('WorkDrive: codes from the names and summaries of examples', async () => {
        expect((await cardOf('Create_Folder')).responses).toEqual([
            { status: '200', description: 'Successfully created folder', codes: [] },
            { status: '409', description: 'Conflict', codes: ['R801 Resource with same name exists'] },
        ])
    })

    test('Desk: an answer in another file, codes from the enum of its error schema', async () => {
        expect((await cardOf('createTicket')).responses).toEqual([
            { status: '422', description: 'Invalid data', codes: ['INVALID_DATA', 'SCOPE_MISMATCH'] },
        ])
    })

    test('stops at a schema that includes itself through allOf', async () => {
        expect((await cardOf('createTicket')).body).toEqual([
            { contentType: 'application/json', fields: [{ name: 'id', type: 'string', required: false, description: '', fields: [] }] },
        ])
    })
})
