import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { mkdir, rm } from 'node:fs/promises'
import { dirname, join } from 'node:path'

import {
    createRunContext,
    finishPullRun,
    listPullChangeRecords,
    runInContext,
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

const cleanResult: PullResult = { summary: [], failures: [], removedPaths: [] }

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

/** A run of one pull. Every run here can save its record, so a missing one fails the test at once. */
async function track(group: TrackedArtifactGroup, pull: () => Promise<PullResult>) {
    const run = createRunContext('cli', 'z-crm:functions:pull')
    const tracked = await trackPullChanges({ projectPath, run, group }, pull)
    const record = await finishPullRun(run)

    if (!record) throw new Error('The pull change record was not saved')

    return { ...tracked, record }
}

describe('trackPullChanges', () => {
    test('records added, changed and removed artifacts of a group', async () => {
        await writeDataFile('zoho-crm/functions/kept/kept.metadata.json', '{"v":1}')
        await writeDataFile('zoho-crm/functions/edited/edited.metadata.json', '{"v":1}')
        await writeDataFile('zoho-crm/functions/gone/gone.metadata.json', '{"v":1}')

        const { record } = await track(functions, async () => {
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
                status: 'done',
                errors: [],
                added: [{ name: 'fresh', path: 'zoho-crm/functions/fresh/fresh.metadata.json' }],
                changed: [{ name: 'edited', path: 'zoho-crm/functions/edited/edited.metadata.json' }],
                removed: [{ name: 'gone', path: 'zoho-crm/functions/gone/gone.metadata.json' }],
            },
        ])
    })

    test('counts an artifact as changed when only a file in its own folder changed', async () => {
        await writeDataFile('zoho-crm/functions/f/f.metadata.json', '{}')
        await writeDataFile('zoho-crm/functions/f/f.deluge', 'void f() {}')

        const { record } = await track(functions, async () => {
            await writeDataFile('zoho-crm/functions/f/f.deluge', 'void f() { info 1; }')

            return cleanResult
        })

        expect(record.changes[0]!.changed).toEqual([{ name: 'f', path: 'zoho-crm/functions/f/f.metadata.json' }])
    })

    test('looks only at the files a group matches', async () => {
        await writeDataFile('zoho-crm/modules/Leads/Leads.metadata.json', '{"v":1}')

        const { record } = await track(fields, async () => {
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

        const { record, result } = await track(functions, async () => cleanResult)

        expect(result).toBe(cleanResult)
        expect(record.changes).toEqual([
            { group: 'functions', label: 'Functions', status: 'done', errors: [], added: [], changed: [], removed: [] },
        ])
        expect(await listPullChangeRecords(projectPath)).toEqual([record])
    })

    test('records a partial and a failed pull and hands the error back', async () => {
        const partial = await track(functions, async () => ({ ...cleanResult, failures: [{ name: 'first', message: 'boom' }] }))
        // Ids order runs by their start time to the millisecond.
        await Bun.sleep(5)
        const failed = await track(functions, async () => {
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

        const run = createRunContext('browser', 'z-crm:functions:pull')
        const tracked = await trackPullChanges({ projectPath, run, group: functions }, async () => cleanResult)

        expect(tracked.result).toEqual(cleanResult)
        expect(await finishPullRun(run)).toBeNull()
    })
})

describe('a run of several pulls', () => {
    const presetRun = () => createRunContext('cli', 'preset pull-crm')
    const pullInRun = (group: TrackedArtifactGroup, result: PullResult = cleanResult) =>
        trackCliPullChanges(group, async () => result)

    test('has one record under the id of the run, with a status and errors per group', async () => {
        const run = presetRun()
        await runInContext(run, async () => {
            await pullInRun(functions)
            await pullInRun(fields, {
                ...cleanResult,
                failures: [{ name: 'Leads', message: 'refused Zoho-oauthtoken 1000.secret' }],
            })
        })
        await finishPullRun(run)

        const records = await listPullChangeRecords(projectPath)

        expect(records).toHaveLength(1)
        expect(records[0]).toMatchObject({
            id: run.id,
            command: 'preset pull-crm',
            groups: ['functions', 'fields'],
            status: 'partial',
            changes: [
                { group: 'functions', status: 'done', errors: [] },
                { group: 'fields', status: 'partial', errors: [{ name: 'Leads' }] },
            ],
        })
        expect(JSON.stringify(records)).not.toContain('1000.secret')
    })

    test('keeps the finished groups when it is interrupted', async () => {
        await runInContext(presetRun(), () => pullInRun(functions))

        expect(await listPullChangeRecords(projectPath)).toMatchObject([
            { status: 'unfinished', groups: ['functions'], changes: [{ status: 'done' }] },
        ])
    })

    test('is failed when it stopped on an error outside a pull', async () => {
        const run = presetRun()
        await runInContext(run, () => pullInRun(functions))

        expect(await finishPullRun(run, new Error('boom'))).toMatchObject({
            status: 'failed',
            changes: [{ status: 'done' }],
        })
    })

    test('has no record when nothing was pulled', async () => {
        expect(await finishPullRun(presetRun())).toBeNull()
        expect(await listPullChangeRecords(projectPath)).toEqual([])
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
