import { afterEach, describe, expect, test } from 'bun:test'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'

import type {
    ArtifactGroupSummary,
    FileEntry,
    LogPage,
    ProjectInfo,
    PullChangeRecord,
    PullRun,
    WidgetSession,
} from '@/commands/browser/browser.types'
import { startBrowserServer } from '@/commands/browser/browser-server.service'

import { credentialsHomeEnvName } from '@zoho-studio/core'
import type { ApiOperationCard } from '@zoho-studio/docs'

import { writeApiDocsFixtures } from '../../support/api-docs'
import { startApiStub } from '../../support/api-stub'
import { startCrmStub, type CrmStub } from '../../support/crm-stub'

let stub: CrmStub | null = null
let server: ReturnType<typeof startBrowserServer> | null = null

afterEach(async () => {
    await server?.stop(true)
    server = null
    await stub?.stop()
    stub = null
})

const jsonHeaders = { 'Content-Type': 'application/json' }

const twoFunctions = [
    { id: '1', name: 'first', api_name: 'first' },
    { id: '2', name: 'second', api_name: 'second' },
]

async function startProject(
    answer: (request: Request) => Response = () => Response.json({}),
    tokens?: Parameters<typeof startApiStub>[2]
) {
    stub = tokens
        ? await startApiStub(answer, (origin) => ({ api: { baseUrl: origin, version: 'v8' } }), tokens)
        : await startCrmStub(answer)
    const page = new Blob(['<div id="app"></div>'], { type: 'text/html' })
    server = startBrowserServer({
        projectPath: stub.projectPath,
        port: 0,
        resolveAsset: async (pathname) => (pathname === '/' ? page : null),
    })

    return { projectPath: stub.projectPath, origin: server.url.origin }
}

async function writeDataFile(projectPath: string, relativePath: string, content: unknown) {
    const filePath = join(projectPath, 'data', relativePath)
    await mkdir(join(filePath, '..'), { recursive: true })
    await Bun.write(filePath, typeof content === 'string' ? content : JSON.stringify(content))
}

async function waitForRun(origin: string, runId: string): Promise<PullRun> {
    for (let attempt = 0; attempt < 100; attempt++) {
        const runs = (await (await fetch(`${origin}/api/pulls`)).json()) as PullRun[]
        const run = runs.find(({ id }) => id === runId)

        if (run && run.status !== 'running') {
            return run
        }

        await Bun.sleep(50)
    }

    throw new Error(`Run ${runId} did not finish`)
}

describe('browser server', () => {
    test('listens on the loopback interface only', async () => {
        await startProject()

        expect(server?.hostname).toBe('127.0.0.1')
    })

    test('reports a group that was never pulled without a count', async () => {
        const { origin } = await startProject()
        const groups = (await (await fetch(`${origin}/api/groups`)).json()) as ArtifactGroupSummary[]
        const functions = groups.find(({ id }) => id === 'functions')

        expect(functions).toMatchObject({
            area: 'crm',
            count: null,
            pulledAt: null,
            relativePath: 'zoho-crm/functions',
        })
    })

    test('offers blueprints as a group pulled per module', async () => {
        const { origin, projectPath } = await startProject()
        await writeDataFile(projectPath, 'zoho-crm/blueprints/Sales Process.json', {})

        const groups = (await (await fetch(`${origin}/api/groups`)).json()) as ArtifactGroupSummary[]
        const blueprints = groups.find(({ id }) => id === 'blueprints')

        expect(blueprints).toMatchObject({
            area: 'crm',
            command: 'z-crm:blueprints:pull',
            options: ['module'],
            relativePath: 'zoho-crm/blueprints',
            count: 1,
        })
    })

    test('offers the pulled CRM widgets as a group', async () => {
        const { origin, projectPath } = await startProject()
        await writeDataFile(projectPath, 'zoho-crm/widgets/Card.json', {})
        await writeDataFile(projectPath, 'zoho-crm/widgets/Dialer.json', {})

        const groups = (await (await fetch(`${origin}/api/groups`)).json()) as ArtifactGroupSummary[]

        expect(groups.find(({ id }) => id === 'widgets')).toMatchObject({
            area: 'crm',
            label: 'Widgets',
            command: 'z-crm:widgets:pull',
            options: [],
            relativePath: 'zoho-crm/widgets',
            count: 2,
        })
    })

    test('counts one artifact per pulled item', async () => {
        const { origin, projectPath } = await startProject()
        await writeDataFile(projectPath, 'zoho-crm/functions/first/first.metadata.json', {})
        await writeDataFile(projectPath, 'zoho-crm/functions/first/first.deluge', 'void x() {}')
        await writeDataFile(projectPath, 'zoho-crm/functions/second/second.metadata.json', {})

        const groups = (await (await fetch(`${origin}/api/groups`)).json()) as ArtifactGroupSummary[]
        const functions = groups.find(({ id }) => id === 'functions')

        expect(functions?.count).toBe(2)
        expect(functions?.pulledAt).not.toBeNull()
        expect(functions?.absolutePath).toBe(join(projectPath, 'data/zoho-crm/functions'))
    })

    test('lists every artifact by its file for the global search', async () => {
        const { origin, projectPath } = await startProject()
        await writeDataFile(projectPath, 'zoho-crm/functions/first/first.metadata.json', {})
        await writeDataFile(projectPath, 'zoho-crm/functions/first/first.deluge', 'void x() {}')
        await writeDataFile(projectPath, 'zoho-crm/workflows/Big Deal.json', {})

        const artifacts = await (await fetch(`${origin}/api/artifacts`)).json()

        expect(artifacts).toEqual([
            { area: 'crm', group: 'functions', name: 'first', path: 'zoho-crm/functions/first/first.metadata.json' },
            { area: 'crm', group: 'workflows', name: 'Big Deal', path: 'zoho-crm/workflows/Big Deal.json' },
        ])
    })

    test('reads trees, files and JSON bundles below data', async () => {
        const { origin, projectPath } = await startProject()
        await writeDataFile(projectPath, 'zoho-crm/workflows/Big Deal.json', { name: 'Big Deal' })

        const tree = (await (await fetch(`${origin}/api/tree?path=zoho-crm&depth=2`)).json()) as FileEntry
        const file = await fetch(`${origin}/api/file?path=${encodeURIComponent('zoho-crm/workflows/Big Deal.json')}`)
        const bundle = await (await fetch(`${origin}/api/json?path=zoho-crm/workflows`)).json()

        expect(tree.children?.[0]?.children?.[0]?.path).toBe('zoho-crm/workflows/Big Deal.json')
        expect(await file.json()).toEqual({ name: 'Big Deal' })
        expect(bundle).toEqual({ 'zoho-crm/workflows/Big Deal.json': { name: 'Big Deal' } })
    })

    test('reads the bundle of a group that was never pulled as empty', async () => {
        const { origin } = await startProject()

        const response = await fetch(`${origin}/api/json?path=zoho-crm/profiles`)

        expect(response.status).toBe(200)
        expect(await response.json()).toEqual({})
    })

    test('refuses a path that leaves data', async () => {
        const { origin } = await startProject()

        const response = await fetch(`${origin}/api/file?path=../.zoho-studio/settings.json`)

        expect(response.status).toBe(400)
    })

    test('runs a pull and reports its summary', async () => {
        const { origin, projectPath } = await startProject((request) =>
            new URL(request.url).pathname.endsWith('/settings/functions')
                ? Response.json({ functions: twoFunctions, info: { more_records: false } })
                : Response.json({ functions: [{ script: 'void f() {}' }] })
        )

        const response = await fetch(`${origin}/api/pulls`, {
            method: 'POST',
            headers: jsonHeaders,
            body: JSON.stringify({ area: 'crm', groups: ['functions'], options: {} }),
        })
        const run = await waitForRun(origin, ((await response.json()) as PullRun).id)

        expect(response.status).toBe(202)
        expect(run).toMatchObject({ status: 'done', total: 2, completed: 2, command: 'z-crm:functions:pull' })
        expect(run.log).toContain('Functions found: 2')
        expect(await Bun.file(join(projectPath, 'data/zoho-crm/functions/first/first.metadata.json')).exists()).toBe(
            true
        )
    })

    test('records what a pull changed and serves it by run, as the list and as the latest', async () => {
        const { origin, projectPath } = await startProject((request) =>
            new URL(request.url).pathname.endsWith('/settings/functions')
                ? Response.json({ functions: twoFunctions, info: { more_records: false } })
                : Response.json({ functions: [{ script: 'void f() {}' }] })
        )
        await writeDataFile(projectPath, 'zoho-crm/functions/gone/gone.metadata.json', { id: '9' })

        expect(await (await fetch(`${origin}/api/pulls/changes/latest`)).json()).toBeNull()

        const response = await fetch(`${origin}/api/pulls`, {
            method: 'POST',
            headers: jsonHeaders,
            body: JSON.stringify({ area: 'crm', groups: ['functions'], options: {} }),
        })
        const run = await waitForRun(origin, ((await response.json()) as PullRun).id)
        const record = (await (
            await fetch(`${origin}/api/pulls/changes?run=${run.id}`)
        ).json()) as PullChangeRecord

        expect(record).toMatchObject({ id: run.id, source: 'browser', command: 'z-crm:functions:pull' })
        expect(record.changes).toEqual([
            {
                group: 'functions',
                label: 'Functions',
                status: 'done',
                errors: [],
                added: [
                    { name: 'first', path: 'zoho-crm/functions/first/first.metadata.json' },
                    { name: 'second', path: 'zoho-crm/functions/second/second.metadata.json' },
                ],
                changed: [],
                removed: [{ name: 'gone', path: 'zoho-crm/functions/gone/gone.metadata.json' }],
            },
        ])
        expect(await (await fetch(`${origin}/api/pulls/changes`)).json()).toEqual([record])
        expect(await (await fetch(`${origin}/api/pulls/changes/latest`)).json()).toEqual(record)
        expect((await fetch(`${origin}/api/pulls/changes?run=missing`)).status).toBe(404)
    })

    test('pulls several groups as one run with one record and one log id', async () => {
        const { origin } = await startProject((request) => {
            const { pathname } = new URL(request.url)

            if (pathname.endsWith('/settings/functions')) {
                return Response.json({ functions: twoFunctions, info: { more_records: false } })
            }

            return pathname.includes('/settings/functions/')
                ? Response.json({ functions: [{ script: '' }] })
                : Response.json({ code: 'NO_PERMISSION', message: 'permission denied' }, { status: 403 })
        })

        const response = await fetch(`${origin}/api/pulls`, {
            method: 'POST',
            headers: jsonHeaders,
            body: JSON.stringify({ area: 'crm', groups: ['webhooks', 'functions'], options: {} }),
        })
        const run = await waitForRun(origin, ((await response.json()) as PullRun).id)
        const records = (await (await fetch(`${origin}/api/pulls/changes`)).json()) as PullChangeRecord[]
        const log = (await (await fetch(`${origin}/api/logs?run=${run.id}`)).json()) as LogPage

        expect(run).toMatchObject({ status: 'partial', command: 'Pull webhooks, functions', pendingGroups: [] })
        expect(records).toHaveLength(1)
        expect(records[0]).toMatchObject({
            id: run.id,
            status: 'partial',
            groups: ['webhooks', 'functions'],
            changes: [
                {
                    group: 'webhooks',
                    status: 'failed',
                    errors: [{ name: null, message: 'permission denied (NO_PERMISSION)' }],
                },
                { group: 'functions', status: 'done', errors: [] },
            ],
        })
        expect(new Set(log.entries.map(({ command }) => command))).toEqual(
            new Set(['z-crm:webhooks:pull', 'z-crm:functions:pull'])
        )
        expect(log.entries.filter(({ level }) => level === 'error')).toHaveLength(1)
    })

    test('refuses a second pull while one is running', async () => {
        const { origin } = await startProject((request) =>
            new URL(request.url).pathname.endsWith('/settings/functions')
                ? Response.json({ functions: twoFunctions, info: { more_records: false } })
                : Response.json({ functions: [{ script: '' }] })
        )
        const pull = () =>
            fetch(`${origin}/api/pulls`, {
                method: 'POST',
                headers: jsonHeaders,
                body: JSON.stringify({ area: 'crm', groups: ['functions'], options: {} }),
            })

        const first = await pull()
        const second = await pull()

        expect(second.status).toBe(409)
        await waitForRun(origin, ((await first.json()) as PullRun).id)
    })

    test('reports a failed pull with its error', async () => {
        const { origin } = await startProject(() => Response.json({ code: 'INVALID' }, { status: 400 }))

        const response = await fetch(`${origin}/api/pulls`, {
            method: 'POST',
            headers: jsonHeaders,
            body: JSON.stringify({ area: 'crm', groups: ['functions'], options: {} }),
        })
        const run = await waitForRun(origin, ((await response.json()) as PullRun).id)

        expect(run.status).toBe('failed')
        expect(run.log.length).toBeGreaterThan(0)
    })

    test('marks a pull that failed for lack of a login', async () => {
        const { origin } = await startProject(() => Response.json({}), {
            accessToken: '',
            refreshToken: '',
            accessTokenExpiresAt: 0,
        })

        const response = await fetch(`${origin}/api/pulls`, {
            method: 'POST',
            headers: jsonHeaders,
            body: JSON.stringify({ area: 'crm', groups: ['functions'], options: {} }),
        })
        const run = await waitForRun(origin, ((await response.json()) as PullRun).id)

        expect(run).toMatchObject({ status: 'failed', authRequired: true })
    })

    test('passes options through to the pull', async () => {
        const { origin } = await startProject()

        const response = await fetch(`${origin}/api/pulls`, {
            method: 'POST',
            headers: jsonHeaders,
            body: JSON.stringify({ area: 'crm', groups: ['fields'], options: { module: '../Leads' } }),
        })
        const run = await waitForRun(origin, ((await response.json()) as PullRun).id)

        expect(run.command).toBe('z-crm:fields:pull --module=../Leads')
        expect(run.status).toBe('failed')
    })

    test('pulls one artifact by id and names --id in the command', async () => {
        const { origin, projectPath } = await startProject((request) =>
            new URL(request.url).pathname.endsWith('/settings/functions')
                ? Response.json({ functions: twoFunctions, info: { more_records: false } })
                : new Response('void f() {}')
        )

        const response = await fetch(`${origin}/api/pulls`, {
            method: 'POST',
            headers: jsonHeaders,
            body: JSON.stringify({ area: 'crm', groups: ['functions'], options: { id: twoFunctions[1]!.id } }),
        })
        const run = await waitForRun(origin, ((await response.json()) as PullRun).id)

        expect(run).toMatchObject({ status: 'done', command: `z-crm:functions:pull --id=${twoFunctions[1]!.id}` })
        expect(await Bun.file(join(projectPath, 'data/zoho-crm/functions/first/first.metadata.json')).exists()).toBe(false)
    })

    test('answers an unknown group with 404', async () => {
        const { origin } = await startProject()

        const response = await fetch(`${origin}/api/pulls`, {
            method: 'POST',
            headers: jsonHeaders,
            body: JSON.stringify({ area: 'crm', groups: ['nothing'], options: {} }),
        })

        expect(response.status).toBe(404)
    })

    test('serves artifact files as plain text', async () => {
        const { origin, projectPath } = await startProject()
        await writeDataFile(projectPath, 'zoho-crm/static-resources/crm/page.html', '<script>alert(1)</script>')

        const response = await fetch(`${origin}/api/file?path=zoho-crm/static-resources/crm/page.html`)

        expect(response.headers.get('Content-Type')).toStartWith('text/plain')
        expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff')
    })

    test('refuses a request from another site', async () => {
        const { origin } = await startProject()

        const response = await fetch(`${origin}/api/pulls`, {
            method: 'POST',
            headers: { ...jsonHeaders, Origin: 'https://evil.example' },
            body: JSON.stringify({ area: 'crm', groups: ['functions'], options: {} }),
        })

        expect(response.status).toBe(403)
    })

    test('refuses a request addressed to another host name', async () => {
        const { origin } = await startProject()

        const response = await fetch(`${origin}/api/project`, { headers: { Host: 'attacker.example' } })

        expect(response.status).toBe(403)
    })

    test('refuses a pull posted without a JSON content type', async () => {
        const { origin } = await startProject()

        const response = await fetch(`${origin}/api/pulls`, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' },
            body: JSON.stringify({ area: 'crm', groups: ['functions'], options: {} }),
        })

        expect(response.status).toBe(415)
    })

    test('lists profiles without their secrets', async () => {
        const { origin } = await startProject()

        expect(await (await fetch(`${origin}/api/profiles`)).json()).toEqual([
            { name: 'test', clientId: '1000.CLIENT' },
        ])
    })

    test('creates a profile and refuses a duplicate name', async () => {
        const { origin } = await startProject()
        const create = (name: string) =>
            fetch(`${origin}/api/profiles`, {
                method: 'POST',
                headers: jsonHeaders,
                body: JSON.stringify({ name, clientId: '1000.NEW', clientSecret: 'new-secret' }),
            })

        const created = await create(' acme ')
        expect(created.status).toBe(201)
        expect(await created.json()).toEqual({ name: 'acme', clientId: '1000.NEW' })
        expect((await create('acme')).status).toBe(409)
        expect(await (await fetch(`${origin}/api/profiles`)).text()).not.toContain('new-secret')
    })

    test('refuses a profile with an empty field', async () => {
        const { origin } = await startProject()
        const response = await fetch(`${origin}/api/profiles`, {
            method: 'POST',
            headers: jsonHeaders,
            body: JSON.stringify({ name: 'acme', clientId: '', clientSecret: 's' }),
        })

        expect(response.status).toBe(400)
    })

    test('refuses a login without a profile', async () => {
        const { origin } = await startProject()
        const post = (body: unknown) =>
            fetch(`${origin}/api/login`, { method: 'POST', headers: jsonHeaders, body: JSON.stringify(body) })

        expect((await post({})).status).toBe(400)
        expect((await post({ profile: ' ' })).status).toBe(400)
    })

    test('reports the login state', async () => {
        const { origin } = await startProject()

        const project = (await (await fetch(`${origin}/api/project`)).json()) as ProjectInfo

        expect(project.auth).toBe('authorized')
    })

    test('serves the page through the asset resolver', async () => {
        const { origin } = await startProject()

        expect(await (await fetch(`${origin}/`)).text()).toBe('<div id="app"></div>')
        expect((await fetch(`${origin}/missing.js`)).status).toBe(404)
    })
})

describe('widgets', () => {
    test('lists the widgets with their scenarios and opens a session on the emulator port', async () => {
        const { projectPath, origin } = await startProject()
        await mkdir(join(projectPath, 'src', 'zoho-crm', 'widgets', 'card', 'testing', 'scenarios'), {
            recursive: true,
        })
        await Bun.write(
            join(projectPath, 'src/zoho-crm/widgets/card/widget.json'),
            JSON.stringify({ url: 'http://127.0.0.1:5050/' })
        )
        await Bun.write(
            join(projectPath, 'src/zoho-crm/widgets/card/testing/scenarios/default.ts'),
            'export default {}'
        )

        expect(await (await fetch(`${origin}/api/widgets`)).json()).toEqual([
            {
                name: 'card',
                url: 'http://127.0.0.1:5050/',
                location: null,
                defaultScenario: null,
                scenarios: ['default'],
            },
        ])

        const session = (await (
            await fetch(`${origin}/api/widgets/sessions`, {
                method: 'POST',
                headers: jsonHeaders,
                body: JSON.stringify({ widget: 'card', scenario: 'default' }),
            })
        ).json()) as WidgetSession

        expect(session.origin).not.toBe(origin)
        expect(session.url).toStartWith(`${session.origin}/harness/`)
        expect(session.scenario).toBe('default')
    })
})

describe('agent docs', () => {
    async function startWithDocs() {
        const started = await startProject()
        await writeApiDocsFixtures(join(process.env[credentialsHomeEnvName]!, 'references'), { build: true })
        return started
    }

    test('summarizes the services of the agent docs', async () => {
        const { origin } = await startProject()
        const docsPath = join(process.env[credentialsHomeEnvName]!, 'references')
        await writeApiDocsFixtures(docsPath)

        expect(await (await fetch(`${origin}/api/docs/api/services`)).json()).toContainEqual({
            name: 'workdrive',
            title: 'Zoho WorkDrive',
            built: false,
            operationCount: 0,
        })
    })

    test('lists the operations of a service, or the ones a query finds', async () => {
        const { origin } = await startWithDocs()

        expect(await (await fetch(`${origin}/api/docs/api/operations?service=workdrive`)).json()).toMatchObject([
            { service: 'workdrive', operationId: 'Create_Folder', method: 'POST', path: '/api/v1/files' },
        ])
        expect(await (await fetch(`${origin}/api/docs/api/operations?q=create+invoice`)).json()).toMatchObject([
            { service: 'books', operationId: 'create_invoice' },
            { service: 'inventory', operationId: 'create_invoice' },
        ])
        expect((await fetch(`${origin}/api/docs/api/operations?service=projects`)).status).toBe(400)
    })

    test('gives the card of an operation, and 404 for an unknown one', async () => {
        const { origin } = await startWithDocs()

        const card = (await (
            await fetch(`${origin}/api/docs/api/operation?service=workdrive&id=Create_Folder`)
        ).json()) as ApiOperationCard
        expect(card).toMatchObject({
            scopes: ['WorkDrive.files.CREATE'],
            responses: [{ status: '200' }, { status: '409', codes: ['R801 Resource with same name exists'] }],
        })
        expect((await fetch(`${origin}/api/docs/api/operation?service=workdrive&id=Nope`)).status).toBe(404)
    })
})

describe('CRM widget build download', () => {
    const zipBytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 1, 2, 3])
    const hosted = { widgets_id: '1001', name: 'Card', hosting: 'Internal' }
    const buildPath = 'zoho-crm/widgets/Card.json'

    test('passes Zoho’s zip on as an attachment named after the file and writes nothing', async () => {
        const { origin, projectPath } = await startProject(
            () => new Response(zipBytes, { headers: { 'Content-Type': 'application/zip' } })
        )
        await writeDataFile(projectPath, buildPath, hosted)
        const filesBefore = await Array.fromAsync(new Bun.Glob('**/*').scan({ cwd: projectPath, dot: true }))

        const response = await fetch(`${origin}/api/widgets/crm/build?path=${encodeURIComponent(buildPath)}`)

        expect(response.status).toBe(200)
        expect(response.headers.get('Content-Disposition')).toBe("attachment; filename*=UTF-8''Card.zip")
        expect(new Uint8Array(await response.arrayBuffer())).toEqual(zipBytes)
        expect(stub!.requestedUrls.map((url) => url.pathname)).toEqual([
            '/crm/v7/settings/widgets/1001/actions/download',
        ])
        expect(await Array.fromAsync(new Bun.Glob('**/*').scan({ cwd: projectPath, dot: true }))).toEqual(filesBefore)
    })

    test('names a non-Latin file safely', async () => {
        const { origin, projectPath } = await startProject(() => new Response(zipBytes))
        await writeDataFile(projectPath, 'zoho-crm/widgets/Віджет 1.json', hosted)

        const response = await fetch(
            `${origin}/api/widgets/crm/build?path=${encodeURIComponent('zoho-crm/widgets/Віджет 1.json')}`
        )

        expect(response.headers.get('Content-Disposition')).toBe(
            `attachment; filename*=UTF-8''${encodeURIComponent('Віджет 1.zip')}`
        )
    })

    test('shows Zoho’s message instead of a file when Zoho refuses', async () => {
        const { origin, projectPath } = await startProject(() =>
            Response.json({ code: 'INVALID_DATA', message: 'the widget has no package', details: {} }, { status: 400 })
        )
        await writeDataFile(projectPath, buildPath, hosted)

        const response = await fetch(`${origin}/api/widgets/crm/build?path=${encodeURIComponent(buildPath)}`)

        expect(response.status).toBe(502)
        expect(await response.json()).toEqual({ error: 'the widget has no package (INVALID_DATA)' })
    })

    test('refuses an answer that is not a zip', async () => {
        const { origin, projectPath } = await startProject(() => Response.json({ widgets: [] }))
        await writeDataFile(projectPath, buildPath, hosted)

        const response = await fetch(`${origin}/api/widgets/crm/build?path=${encodeURIComponent(buildPath)}`)

        expect(response.status).toBe(502)
        expect(((await response.json()) as { error: string }).error).toContain('something other than a zip')
    })

    test('offers no build for an external widget and asks Zoho nothing', async () => {
        const { origin, projectPath } = await startProject()
        await writeDataFile(projectPath, buildPath, { ...hosted, hosting: 'External' })

        const response = await fetch(`${origin}/api/widgets/crm/build?path=${encodeURIComponent(buildPath)}`)

        expect(response.status).toBe(400)
        expect(stub!.requestedUrls).toEqual([])
    })

    test('reads only pulled widget files', async () => {
        const { origin } = await startProject()

        const response = await fetch(
            `${origin}/api/widgets/crm/build?path=${encodeURIComponent('../.zoho-studio/settings.json')}`
        )

        expect(response.status).toBe(400)
    })
})
