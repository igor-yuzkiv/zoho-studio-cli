import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { existsSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { buildApiOperationCard, findApiOperations, loadApiSpecIndex, searchApiOperations, findApiSpecService } from '@zoho-studio/zoho-api'

import { createApiSpecsHome, removeApiSpecsHome } from '../../support/api-specs'

let home: string
let specsPath: string

beforeEach(async () => {
    ;({ home, specsPath } = await createApiSpecsHome())
})

afterEach(async () => {
    await removeApiSpecsHome(home)
})

describe('searchApiOperations', () => {
    test('finds operations holding every word across the installed services, with scopes', async () => {
        expect(await searchApiOperations(['create', 'folder'], { specsPath })).toEqual([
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
        expect((await searchApiOperations(['create'], { specsPath })).map((entry) => `${entry.service} ${entry.operationId}`).sort()).toEqual([
            'books create_invoice',
            'crm createFields',
            'desk createTicket',
            'inventory create_invoice',
            'workdrive Create_Folder',
        ])
    })

    test('ranks an operation whose id holds the words above one whose summary does', async () => {
        await writeFile(
            join(specsPath, 'zohodesk-oas/v1.0/Bug.json'),
            JSON.stringify({ paths: { '/api/v1/tickets/{id}/bug': { post: { operationId: 'addBug', summary: 'Create and link a bug to a ticket' } } } })
        )

        expect((await searchApiOperations(['create', 'ticket'], { specsPath, service: 'desk' })).map((entry) => entry.operationId)).toEqual(['createTicket', 'addBug'])
    })

    test('looks only in the asked service and skips files under operations/ and examples/', async () => {
        expect((await searchApiOperations(['create'], { specsPath, service: 'desk' })).map((entry) => entry.operationId)).toEqual(['createTicket'])
        expect((await loadApiSpecIndex(findApiSpecService('crm')!, specsPath)).map((entry) => entry.file)).toEqual(['fields/fields.yaml'])
    })

    test('names the install command for a service that is not installed, and rejects an unknown one', async () => {
        await removeApiSpecsHome(join(specsPath, 'books-oas'))
        await expect(searchApiOperations(['x'], { specsPath, service: 'books' })).rejects.toThrow('bun run api-specs --service books')
        await expect(searchApiOperations(['x'], { specsPath, service: 'projects' })).rejects.toThrow('Unknown service "projects"')
    })

    test('rebuilds the cached index when a spec file changes', async () => {
        const workdrive = findApiSpecService('workdrive')!
        await loadApiSpecIndex(workdrive, specsPath)
        expect(existsSync(join(specsPath, '.index', 'workdrive.json'))).toBe(true)

        await writeFile(join(specsPath, 'zohoworkdrive-oas/v1.0/files.json'), JSON.stringify({ paths: { '/x': { get: { operationId: 'Other' } } } }))

        expect((await loadApiSpecIndex(workdrive, specsPath)).map((entry) => entry.operationId)).toEqual(['Other'])
    })
})

describe('buildApiOperationCard', () => {

    async function cardOf(operationId: string) {
        const [entry] = await findApiOperations(operationId, { specsPath })
        return buildApiOperationCard(entry!, specsPath)
    }

    test('CRM: parameters, the body with required fields and enums, codes from example values, the markdown path', async () => {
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
