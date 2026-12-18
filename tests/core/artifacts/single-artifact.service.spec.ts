import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { assertSingleArtifactScope, pullSingleArtifact, resolveSingleArtifactFileName, writeArtifactJson } from '@zoho-studio/core'

let projectPath: string

beforeEach(async () => {
    projectPath = await mkdtemp(join(tmpdir(), 'zoho-studio-single-'))
})

afterEach(async () => {
    await rm(projectPath, { recursive: true, force: true })
})

const segments = ['zoho-crm', 'webhooks']
const folder = () => join(projectPath, 'data', ...segments)

describe('resolveSingleArtifactFileName', () => {
    test('keeps the name of the file that already holds the id', async () => {
        await writeArtifactJson(projectPath, [...segments, 'Old name.json'], { id: '7', name: 'Old name' })

        expect(await resolveSingleArtifactFileName(projectPath, segments, { id: '7', name: 'New name' })).toBe('Old name.json')
    })

    test('names a new record by the usual rule, with its id on a collision', async () => {
        await writeArtifactJson(projectPath, [...segments, 'Hook.json'], { id: '1', name: 'Hook' })

        expect(await resolveSingleArtifactFileName(projectPath, segments, { id: '2', name: 'Hook' })).toBe('Hook.2.json')
        expect(await resolveSingleArtifactFileName(projectPath, segments, { id: '3', name: 'Other' })).toBe('Other.json')
    })
})

describe('assertSingleArtifactScope', () => {
    test('refuses --id together with the scope option', () => {
        expect(() => assertSingleArtifactScope({ id: '1', module: 'Leads' }, 'module')).toThrow('either --id or --module')
        expect(() => assertSingleArtifactScope({ id: '1' }, 'module')).not.toThrow()
        expect(() => assertSingleArtifactScope({ module: 'Leads' }, 'module')).not.toThrow()
    })
})

describe('pullSingleArtifact', () => {
    test('writes only the record and moves nothing', async () => {
        await writeArtifactJson(projectPath, [...segments, 'Other.json'], { id: '9', name: 'Other' })

        const result = await pullSingleArtifact({
            projectPath,
            segments,
            id: '1',
            label: 'webhook',
            fetch: async (id) => ({ id, name: 'Hook' }),
            describeError: String,
        })

        expect(result.removedPaths).toEqual([])
        expect((await readdir(folder())).sort()).toEqual(['Hook.json', 'Other.json'])
    })

    test('a failed fetch names the id and writes nothing', async () => {
        await writeArtifactJson(projectPath, [...segments, 'Hook.json'], { id: '1', name: 'Kept' })

        await expect(
            pullSingleArtifact({
                projectPath,
                segments,
                id: '1',
                label: 'webhook',
                fetch: async () => {
                    throw new Error('gone')
                },
                describeError: (error) => (error as Error).message,
            })
        ).rejects.toThrow('Could not pull the webhook with id "1": gone')
        expect(await Bun.file(join(folder(), 'Hook.json')).json()).toEqual({ id: '1', name: 'Kept' })
    })
})
