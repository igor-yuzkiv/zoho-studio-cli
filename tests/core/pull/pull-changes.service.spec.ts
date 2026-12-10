import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { mkdir, rm } from 'node:fs/promises'
import { dirname, join } from 'node:path'

import {
    listPullChangeRecords,
    trackCliPullChanges,
    trackPullChanges,
    type PullResult,
    type TrackedArtifactGroup,
} from '@zoho-studio/core'

import { createTempProject, removeTempProject } from '../../support/temp-project'

const functions: TrackedArtifactGroup = {
    id: 'functions',
    label: 'Functions',
    relativePath: 'zoho-crm/functions',
    artifactPattern: '*/*.metadata.json',
    artifactOwnsFolder: true,
}

const fields: TrackedArtifactGroup = {
    id: 'fields',
    label: 'Fields',
    relativePath: 'zoho-crm/modules',
    artifactPattern: '*/fields/*.json',
}

const cleanResult: PullResult = { summary: [], failedCount: 0, removedPaths: [] }

let projectPath: string

beforeEach(async () => {
    projectPath = await createTempProject()
})

afterEach(async () => {
    await removeTempProject(projectPath)
})

async function writeDataFile(relativePath: string, content: string) {
    const filePath = join(projectPath, 'data', relativePath)
    await mkdir(dirname(filePath), { recursive: true })
    await Bun.write(filePath, content)
}

/** Every run here can save its record, so a missing one fails the test at once. */
async function track(groups: TrackedArtifactGroup[], pull: () => Promise<PullResult>) {
    const tracked = await trackPullChanges(
        { projectPath, source: 'cli', command: 'z-crm:functions:pull', groups },
        pull
    )

    if (!tracked.record) throw new Error('The pull change record was not saved')

    return { ...tracked, record: tracked.record }
}

describe('trackPullChanges', () => {
    test('records added, changed and removed artifacts of a group', async () => {
        await writeDataFile('zoho-crm/functions/kept/kept.metadata.json', '{"v":1}')
        await writeDataFile('zoho-crm/functions/edited/edited.metadata.json', '{"v":1}')
        await writeDataFile('zoho-crm/functions/gone/gone.metadata.json', '{"v":1}')

        const { record } = await track([functions], async () => {
            await writeDataFile('zoho-crm/functions/edited/edited.metadata.json', '{"v":2}')
            await writeDataFile('zoho-crm/functions/fresh/fresh.metadata.json', '{"v":1}')
            await rm(join(projectPath, 'data/zoho-crm/functions/gone'), { recursive: true })

            return cleanResult
        })

        expect(record).toMatchObject({ source: 'cli', command: 'z-crm:functions:pull', groups: ['functions'] })
        expect(record.status).toBe('done')
        expect(record.changes).toEqual([
            {
                group: 'functions',
                label: 'Functions',
                added: [{ name: 'fresh', path: 'zoho-crm/functions/fresh/fresh.metadata.json' }],
                changed: [{ name: 'edited', path: 'zoho-crm/functions/edited/edited.metadata.json' }],
                removed: [{ name: 'gone', path: 'zoho-crm/functions/gone/gone.metadata.json' }],
            },
        ])
    })

    test('counts an artifact as changed when only a file in its own folder changed', async () => {
        await writeDataFile('zoho-crm/functions/f/f.metadata.json', '{}')
        await writeDataFile('zoho-crm/functions/f/f.deluge', 'void f() {}')

        const { record } = await track([functions], async () => {
            await writeDataFile('zoho-crm/functions/f/f.deluge', 'void f() { info 1; }')

            return cleanResult
        })

        expect(record.changes[0]!.changed).toEqual([{ name: 'f', path: 'zoho-crm/functions/f/f.metadata.json' }])
    })

    test('looks only at the files a group matches', async () => {
        await writeDataFile('zoho-crm/modules/Leads/Leads.metadata.json', '{"v":1}')

        const { record } = await track([fields], async () => {
            await writeDataFile('zoho-crm/modules/Leads/Leads.metadata.json', '{"v":2}')
            await writeDataFile('zoho-crm/modules/Leads/fields/Email.json', '{}')

            return cleanResult
        })

        expect(record.changes[0]).toMatchObject({
            added: [{ name: 'Email', path: 'zoho-crm/modules/Leads/fields/Email.json' }],
            changed: [],
            removed: [],
        })
    })

    test('records a pull that changed nothing with empty lists', async () => {
        await writeDataFile('zoho-crm/functions/f/f.metadata.json', '{}')

        const { record, result } = await track([functions], async () => cleanResult)

        expect(result).toBe(cleanResult)
        expect(record.changes).toEqual([
            { group: 'functions', label: 'Functions', added: [], changed: [], removed: [] },
        ])
        expect(await listPullChangeRecords(projectPath)).toEqual([record])
    })

    test('records a partial and a failed pull and hands the error back', async () => {
        const partial = await track([functions], async () => ({ ...cleanResult, failedCount: 1 }))
        // Ids order runs by their start time to the millisecond.
        await Bun.sleep(5)
        const failed = await track([functions], async () => {
            throw new Error('boom')
        })

        expect(partial.record.status).toBe('partial')
        expect(failed.record.status).toBe('failed')
        expect((failed.error as Error).message).toBe('boom')
        expect((await listPullChangeRecords(projectPath)).map(({ id }) => id)).toEqual([
            failed.record.id,
            partial.record.id,
        ])
    })
})

describe('trackPullChanges when the record cannot be saved', () => {
    test('still hands back the pull result, without a record', async () => {
        // A file where the records folder should be makes every save fail.
        await Bun.write(join(projectPath, 'logs/pulls'), 'not a folder')

        const tracked = await trackPullChanges(
            { projectPath, source: 'browser', command: 'z-crm:functions:pull', groups: [functions] },
            async () => cleanResult
        )

        expect(tracked.result).toEqual(cleanResult)
        expect(tracked.record).toBeNull()
    })
})

describe('trackCliPullChanges', () => {
    test('records the pull in the current project and rethrows its error', async () => {
        expect(await trackCliPullChanges(functions, async () => cleanResult)).toBe(cleanResult)
        expect(
            trackCliPullChanges(functions, async () => {
                throw new Error('boom')
            })
        ).rejects.toThrow('boom')
    })
})
