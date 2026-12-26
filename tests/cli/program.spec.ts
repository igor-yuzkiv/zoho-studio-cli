import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test'
import { join } from 'node:path'

import { listPullChangeRecords, resolveDailyLogFilePath } from '@zoho-studio/core'

import { runProgram } from '@/program'

import { startApiStub } from '../support/api-stub'
import type { CrmStub } from '../support/crm-stub'

const functions = [{ id: '1', name: 'first', api_name: 'first' }]

let stub: CrmStub | null = null
let output: ReturnType<typeof spyOn>

beforeEach(() => {
    output = spyOn(console, 'log').mockImplementation(() => {})
})

afterEach(async () => {
    output.mockRestore()
    process.exitCode = 0
    await stub?.stop()
    stub = null
})

async function startProject(presets: Record<string, string[]>, answer: (pathname: string) => Response) {
    stub = await startApiStub(
        (request) => answer(new URL(request.url).pathname),
        (origin) => ({ api: { baseUrl: origin, version: 'v8' }, presets })
    )

    return stub.projectPath
}

async function readLog(projectPath: string): Promise<Record<string, unknown>[]> {
    const contents = await Bun.file(resolveDailyLogFilePath(join(projectPath, 'logs/zoho-studio-cli.log'))).text()

    return contents
        .trim()
        .split('\n')
        .map((line) => JSON.parse(line))
}

const refused = (code: string) => Response.json({ code, message: 'refused' }, { status: 400 })

const answerFunctions = (pathname: string) =>
    pathname.endsWith('/settings/functions')
        ? Response.json({ functions, info: { more_records: false } })
        : Response.json({ functions: [{ script: '' }] })

describe('runProgram', () => {
    test('writes one record for a preset, under the id its log lines carry', async () => {
        const projectPath = await startProject(
            { both: ['z-crm:functions:pull', 'z-crm:webhooks:pull'] },
            (pathname) =>
                pathname.includes('functions') ? answerFunctions(pathname) : Response.json({ webhooks: [] })
        )

        await runProgram(['preset', 'both'])

        const records = await listPullChangeRecords(projectPath)
        const log = await readLog(projectPath)

        expect(records).toMatchObject([
            { command: 'preset both', status: 'done', groups: ['functions', 'webhooks'] },
        ])
        expect(new Set(log.map(({ runId }) => runId))).toEqual(new Set([records[0]!.id]))
        expect(log.at(-1)).toMatchObject({ level: 30, msg: 'Preset finished' })
    })

    test('closes the record as failed when a step stops the preset', async () => {
        const projectPath = await startProject(
            { both: ['z-crm:functions:pull', 'z-crm:webhooks:pull', 'z-crm:profiles:pull'] },
            (pathname) => (pathname.includes('functions') ? answerFunctions(pathname) : refused('INVALID'))
        )

        await expect(runProgram(['preset', 'both'])).rejects.toThrow('stopped at step 2 (z-crm:webhooks:pull)')

        expect(await listPullChangeRecords(projectPath)).toMatchObject([
            {
                status: 'failed',
                changes: [
                    { group: 'functions', status: 'done' },
                    { group: 'webhooks', status: 'failed', errors: [{ name: null, message: 'refused (INVALID)' }] },
                ],
            },
        ])
    })

    test('logs the error of a pull by id, once and with what Zoho answered', async () => {
        const projectPath = await startProject({}, () => refused('INVALID'))

        await expect(runProgram(['z-crm:webhooks:pull', '--id', '7'])).rejects.toThrow('refused')

        const errors = (await readLog(projectPath)).filter(({ level }) => level === 50)

        expect(errors).toMatchObject([
            { command: 'z-crm:webhooks:pull', err: { cause: { status: 400, zoho: { code: 'INVALID' } } } },
        ])
    })

    test('logs an error of a command that pulls nothing, without its arguments', async () => {
        const projectPath = await startProject({}, () => Response.json({}))
        const args = ['z-crm:functions:run', 'missing', '--from', 'src', '--force', '--arg', 'email=client@example.com']

        await expect(runProgram(args)).rejects.toThrow()

        const log = await readLog(projectPath)

        expect(log).toMatchObject([{ level: 50, command: 'z-crm:functions:run', msg: 'Command failed' }])
        expect(JSON.stringify(log)).not.toContain('client@example.com')
        expect(await listPullChangeRecords(projectPath)).toEqual([])
    })

    test('warns about what Zoho does not support and about a pull that lost items', async () => {
        const projectPath = await startProject({}, (pathname) =>
            pathname.endsWith('/settings/functions') ? answerFunctions(pathname) : refused('NOT_SUPPORTED')
        )
        await Bun.write(join(projectPath, 'data/zoho-crm/modules/Leads/Leads.metadata.json'), '{"api_name":"Leads"}')

        await runProgram(['z-crm:layouts:pull'])

        expect((await readLog(projectPath)).map(({ level, msg }) => [level, msg])).toEqual([
            [30, 'Starting layouts pull'],
            [30, 'Local modules found'],
            [40, 'Failed to pull module layouts'],
            [40, 'Layouts pull finished'],
        ])
    })
})
