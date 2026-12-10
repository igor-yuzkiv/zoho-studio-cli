import { afterEach, describe, expect, test } from 'bun:test'
import { mkdir, mkdtemp, realpath, rm, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import type { ProjectInfo } from '@/commands/browser/browser.types'
import { startBrowserServer } from '@/commands/browser/browser-server.service'
import { buildOpenCommand, type ProgramLauncher } from '@/commands/browser/project-opener.service'

import { createTempProject, removeTempProject } from '../../support/temp-project'

let projectPath: string | null = null
let outsidePath: string | null = null
let server: ReturnType<typeof startBrowserServer> | null = null

afterEach(async () => {
    await server?.stop(true)
    server = null
    if (projectPath) await removeTempProject(projectPath)
    if (outsidePath) await rm(outsidePath, { recursive: true, force: true })
    projectPath = null
    outsidePath = null
})

function fakeLauncher(platform: NodeJS.Platform, programs: string[] = ['code', 'open', 'xdg-open']) {
    const launched: string[][] = []
    const launcher: ProgramLauncher = {
        platform,
        has: (program) => programs.includes(program),
        launch: (command) => launched.push(command),
    }
    return { launcher, launched }
}

async function startProject(launcher: ProgramLauncher) {
    projectPath = await realpath(await createTempProject())
    await mkdir(join(projectPath, 'data', 'functions'), { recursive: true })
    await Bun.write(join(projectPath, 'data', 'functions', 'first.dg'), 'return 1;')
    server = startBrowserServer({ projectPath, port: 0, resolveAsset: async () => null, launcher })
    return { projectPath, origin: server.url.origin }
}

function postOpen(origin: string, body: unknown, headers: Record<string, string> = {}) {
    return fetch(`${origin}/api/open`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(body),
    })
}

async function errorOf(response: Response) {
    return ((await response.json()) as { error: string }).error
}

describe('POST /api/open', () => {
    test('opens a file at a line in VS Code', async () => {
        const { launcher, launched } = fakeLauncher('linux')
        const { projectPath, origin } = await startProject(launcher)

        const response = await postOpen(origin, { target: 'editor', path: 'data/functions/first.dg', line: 3 })

        expect(response.status).toBe(204)
        expect(launched).toEqual([['code', '-g', `${projectPath}/data/functions/first.dg:3`]])
    })

    test('opens a file without a line, and the project itself, in VS Code', async () => {
        const { launcher, launched } = fakeLauncher('linux')
        const { projectPath, origin } = await startProject(launcher)

        await postOpen(origin, { target: 'editor', path: 'data/functions/first.dg' })
        await postOpen(origin, { target: 'editor', path: '' })

        expect(launched).toEqual([
            ['code', `${projectPath}/data/functions/first.dg`],
            ['code', projectPath],
        ])
    })

    test('reveals a folder on Linux through xdg-open, using the parent of a file', async () => {
        const { launcher, launched } = fakeLauncher('linux')
        const { projectPath, origin } = await startProject(launcher)

        await postOpen(origin, { target: 'folder', path: 'data/functions/first.dg' })
        await postOpen(origin, { target: 'folder', path: 'data' })

        expect(launched).toEqual([
            ['xdg-open', `${projectPath}/data/functions`],
            ['xdg-open', `${projectPath}/data`],
        ])
    })

    test('reveals a file or a folder on macOS through open', async () => {
        const { launcher, launched } = fakeLauncher('darwin')
        const { projectPath, origin } = await startProject(launcher)

        await postOpen(origin, { target: 'folder', path: 'data/functions/first.dg' })
        await postOpen(origin, { target: 'folder', path: '' })

        expect(launched).toEqual([
            ['open', '-R', `${projectPath}/data/functions/first.dg`],
            ['open', projectPath],
        ])
    })

    test('refuses paths outside the project, symlinks included', async () => {
        const { launcher, launched } = fakeLauncher('linux')
        const { projectPath, origin } = await startProject(launcher)
        outsidePath = await mkdtemp(join(tmpdir(), 'outside-'))
        await symlink(outsidePath, join(projectPath, 'escape'))

        for (const path of ['..', 'data/../../etc', '/etc', 'escape']) {
            const response = await postOpen(origin, { target: 'folder', path })
            expect(response.status).toBe(400)
            expect(await errorOf(response)).toContain('inside')
        }
        expect(launched).toEqual([])
    })

    test('rejects an unknown target, a bad line, and a missing file', async () => {
        const { launcher } = fakeLauncher('linux')
        const { origin } = await startProject(launcher)

        expect((await postOpen(origin, { target: 'terminal', path: '' })).status).toBe(400)
        expect((await postOpen(origin, { target: 'editor', path: '', line: -1 })).status).toBe(400)
        expect((await postOpen(origin, { target: 'editor', path: 'nope.txt' })).status).toBe(404)
    })

    test('explains how to install code when it is not on PATH', async () => {
        const { launcher, launched } = fakeLauncher('darwin', ['open'])
        const { origin } = await startProject(launcher)

        const response = await postOpen(origin, { target: 'editor', path: '' })

        expect(response.status).toBe(409)
        expect(await errorOf(response)).toContain("Install 'code' command in PATH")
        expect(launched).toEqual([])
    })

    test('reports a missing file manager tool', async () => {
        const { launcher } = fakeLauncher('linux', [])
        const { origin } = await startProject(launcher)

        const response = await postOpen(origin, { target: 'folder', path: '' })

        expect(response.status).toBe(409)
        expect(await errorOf(response)).toContain('xdg-open')
    })

    test('refuses a foreign origin and a non-JSON request', async () => {
        const { launcher, launched } = fakeLauncher('linux')
        const { origin } = await startProject(launcher)

        const foreign = await postOpen(origin, { target: 'editor', path: '' }, { Origin: 'http://evil.test' })
        const plain = await fetch(`${origin}/api/open`, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' },
            body: JSON.stringify({ target: 'editor', path: '' }),
        })

        expect(foreign.status).toBe(403)
        expect(plain.status).toBe(415)
        expect(launched).toEqual([])
    })

    test('tells the page whether code is available', async () => {
        const { launcher } = fakeLauncher('linux', [])
        const { origin } = await startProject(launcher)

        const project = (await (await fetch(`${origin}/api/project`)).json()) as ProjectInfo

        expect(project.editorAvailable).toBe(false)
    })
})

describe('buildOpenCommand', () => {
    test('ignores a line for a directory in the editor', () => {
        expect(buildOpenCommand('editor', '/p', true, 'linux', 5)).toEqual(['code', '/p'])
    })
})
