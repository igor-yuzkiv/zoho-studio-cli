import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { readdir } from 'node:fs/promises'

import {
    keptPullChangeRecordsCount,
    listPullChangeRecords,
    readPullChangeRecord,
    resolvePullChangesPath,
    savePullChangeRecord,
    type PullChangeRecord,
} from '@zoho-studio/core'

import { createTempProject, removeTempProject } from '../../support/temp-project'

let projectPath: string

beforeEach(async () => {
    projectPath = await createTempProject()
})

afterEach(async () => {
    await removeTempProject(projectPath)
})

function buildRecord(id: string): PullChangeRecord {
    return {
        id,
        source: 'cli',
        command: 'z-crm:modules:pull',
        groups: ['modules'],
        status: 'done',
        startedAt: '2026-12-10T10:00:00.000Z',
        finishedAt: '2026-12-10T10:00:01.000Z',
        changes: [],
    }
}

describe('pull change records', () => {
    test('are saved under logs/pulls and listed newest first', async () => {
        await savePullChangeRecord(projectPath, buildRecord('2026-12-10T10-00-00-000Z-a'))
        await savePullChangeRecord(projectPath, buildRecord('2026-12-10T11-00-00-000Z-b'))

        expect(resolvePullChangesPath(projectPath)).toBe(`${projectPath}/logs/pulls`)
        expect((await listPullChangeRecords(projectPath)).map(({ id }) => id)).toEqual([
            '2026-12-10T11-00-00-000Z-b',
            '2026-12-10T10-00-00-000Z-a',
        ])
    })

    test('keep only the newest runs', async () => {
        for (let index = 0; index <= keptPullChangeRecordsCount; index++) {
            await savePullChangeRecord(
                projectPath,
                buildRecord(`2026-12-10T10-00-00-${String(index).padStart(3, '0')}Z`)
            )
        }

        const names = await readdir(resolvePullChangesPath(projectPath))

        expect(names).toHaveLength(keptPullChangeRecordsCount)
        expect(names).not.toContain('2026-12-10T10-00-00-000Z.json')
    })

    test('answer an empty list and null when nothing was pulled, and refuse an id that leaves the folder', async () => {
        expect(await listPullChangeRecords(projectPath)).toEqual([])
        expect(await readPullChangeRecord(projectPath, 'missing')).toBeNull()
        expect(await readPullChangeRecord(projectPath, '../settings')).toBeNull()
    })
})
