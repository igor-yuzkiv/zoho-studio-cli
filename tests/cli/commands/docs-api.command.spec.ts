import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test'

import { credentialsHomeEnvName } from '@zoho-studio/core'

import { createBuiltApiDocsHome, removeApiSpecsHome } from '../../support/api-docs'

const { searchApiCommand, showApiCommand } = await import('@/commands/docs/api')

let home: string
let printed: string[]
const previousHome = process.env[credentialsHomeEnvName]

beforeEach(async () => {
    ;({ home } = await createBuiltApiDocsHome())
    process.env[credentialsHomeEnvName] = home
    printed = []
    spyOn(console, 'log').mockImplementation((line: unknown) => printed.push(String(line)))
})

afterEach(async () => {
    if (previousHome === undefined) delete process.env[credentialsHomeEnvName]
    else process.env[credentialsHomeEnvName] = previousHome
    await removeApiSpecsHome(home)
})

describe('docs:api:search', () => {
    test('prints a line per operation with its service, id, method, path and scopes', async () => {
        await searchApiCommand.parseAsync(['create', 'folder'], { from: 'user' })

        expect(printed).toEqual(['workdrive  Create_Folder  POST /api/v1/files  [WorkDrive.files.CREATE]  — Create Folder'])
    })

    test('says so when nothing matches, and prints JSON with --json', async () => {
        await searchApiCommand.parseAsync(['nothing', 'here'], { from: 'user' })
        await searchApiCommand.parseAsync(['ticket', '--service', 'desk', '--json'], { from: 'user' })

        expect(printed[0]).toBe('No operation holds every word of "nothing here".')
        expect(JSON.parse(printed[1]!)).toMatchObject([{ service: 'desk', operationId: 'createTicket', scopes: ['Desk.tickets.CREATE'] }])
    })
})

describe('docs:api:show', () => {
    test('prints the card of an operation with its scopes and error codes', async () => {
        await showApiCommand.parseAsync(['Create_Folder'], { from: 'user' })

        expect(printed.join('\n')).toBe(
            [
                '# POST /api/v1/files',
                'workdrive · Create_Folder',
                'Scopes: WorkDrive.files.CREATE',
                '',
                'Responses:',
                '  200 Successfully created folder',
                '  409 Conflict',
                '      R801 Resource with same name exists',
            ].join('\n')
        )
    })

    test('asks for --service when several services have the id, and shows it with one', async () => {
        await expect(showApiCommand.parseAsync(['create_invoice'], { from: 'user' })).rejects.toThrow(
            '"create_invoice" is in several services: books, inventory. Pass --service.'
        )

        await showApiCommand.parseAsync(['create_invoice', '--service', 'books'], { from: 'user' })
        expect(printed[0]).toStartWith('# POST /invoices\nbooks · create_invoice')
    })

    test('points to docs:api:search for an unknown id', async () => {
        await expect(showApiCommand.parseAsync(['Nope'], { from: 'user' })).rejects.toThrow('find its id with docs:api:search')
    })
})
