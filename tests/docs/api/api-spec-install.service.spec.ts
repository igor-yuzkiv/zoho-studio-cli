import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { apiSpecArchiveHashFileName, installApiSpec, updateApiDocs, type ApiDocsService } from '@zoho-studio/docs'

let root: string
let specsPath: string

function git(cwd: string, ...args: string[]) {
    const result = Bun.spawnSync(['git', '-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd, stdout: 'pipe', stderr: 'pipe' })
    if (result.exitCode !== 0) throw new Error(result.stderr.toString())
}

async function makeOrigin(): Promise<string> {
    const origin = join(root, 'origin')
    await mkdir(origin)
    git(origin, 'init', '-q', '-b', 'main')
    await writeFile(join(origin, 'a.json'), '{}')
    git(origin, 'add', '.')
    git(origin, 'commit', '-q', '-m', 'first')
    return origin
}

async function zipOf(files: Record<string, string>, dir: string): Promise<Uint8Array> {
    await mkdir(dir, { recursive: true })
    for (const [name, content] of Object.entries(files)) await writeFile(join(dir, name), content)
    Bun.spawnSync(['zip', '-q', '-r', 'out.zip', ...Object.keys(files)], { cwd: dir })
    return new Uint8Array(await Bun.file(join(dir, 'out.zip')).arrayBuffer())
}

beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'api-docs-install-'))
    specsPath = join(root, 'references')
})

afterEach(async () => {
    await rm(root, { recursive: true, force: true })
})

describe('installApiSpec from git', () => {
    test('clones, then reports current, then updated after a new commit', async () => {
        const origin = await makeOrigin()
        const service: ApiDocsService = { name: 'demo', title: 'Demo', source: { kind: 'git', url: origin }, dirName: 'demo-oas', specPath: '.' }

        expect(await installApiSpec(service, specsPath)).toEqual({ service: 'demo', status: 'installed' })
        expect(existsSync(join(specsPath, 'demo-oas', 'a.json'))).toBe(true)
        expect(await installApiSpec(service, specsPath)).toEqual({ service: 'demo', status: 'current' })

        await writeFile(join(origin, 'b.json'), '{}')
        git(origin, 'add', '.')
        git(origin, 'commit', '-q', '-m', 'second')

        expect(await installApiSpec(service, specsPath)).toEqual({ service: 'demo', status: 'updated' })
        expect(existsSync(join(specsPath, 'demo-oas', 'b.json'))).toBe(true)
    })

    test('leaves a folder that is not a git clone alone', async () => {
        await mkdir(join(specsPath, 'demo-oas'), { recursive: true })
        await writeFile(join(specsPath, 'demo-oas', 'mine.txt'), 'x')
        const service: ApiDocsService = { name: 'demo', title: 'Demo', source: { kind: 'git', url: join(root, 'nope') }, dirName: 'demo-oas', specPath: '.' }

        expect(await installApiSpec(service, specsPath)).toMatchObject({ status: 'left-alone' })
        expect(await readFile(join(specsPath, 'demo-oas', 'mine.txt'), 'utf8')).toBe('x')
    })

    test('leaves a clone of another repository alone instead of pulling it', async () => {
        const origin = await makeOrigin()
        const fork: ApiDocsService = { name: 'demo', title: 'Demo', source: { kind: 'git', url: origin }, dirName: 'demo-oas', specPath: '.' }
        await installApiSpec(fork, specsPath)
        await writeFile(join(origin, 'b.json'), '{}')
        git(origin, 'add', '.')
        git(origin, 'commit', '-q', '-m', 'second')
        const service: ApiDocsService = { ...fork, source: { kind: 'git', url: join(root, 'official') } }

        expect(await installApiSpec(service, specsPath)).toMatchObject({ status: 'left-alone', detail: expect.stringContaining(origin) })
        expect(existsSync(join(specsPath, 'demo-oas', 'b.json'))).toBe(false)
    })
})

describe('installApiSpec from a zip archive', () => {
    let archive: Uint8Array
    let server: ReturnType<typeof Bun.serve>
    let service: ApiDocsService

    beforeEach(async () => {
        archive = await zipOf({ 'contacts.yml': 'openapi: 3.0.0' }, join(root, 'zip1'))
        server = Bun.serve({ port: 0, fetch: () => new Response(archive) })
        service = { name: 'books', title: 'Books', source: { kind: 'zip', url: `${server.url}openapi-all.zip` }, dirName: 'books-oas', specPath: '.' }
    })

    afterEach(() => server.stop(true))

    test('unpacks, then reports current while the archive is the same, then replaces the files', async () => {
        expect(await installApiSpec(service, specsPath)).toEqual({ service: 'books', status: 'installed' })
        expect(await readFile(join(specsPath, 'books-oas', 'contacts.yml'), 'utf8')).toBe('openapi: 3.0.0')
        expect(existsSync(join(specsPath, 'books-oas', apiSpecArchiveHashFileName))).toBe(true)

        expect(await installApiSpec(service, specsPath)).toEqual({ service: 'books', status: 'current' })

        archive = await zipOf({ 'items.yml': 'openapi: 3.0.0' }, join(root, 'zip2'))
        expect(await installApiSpec(service, specsPath)).toEqual({ service: 'books', status: 'updated' })
        expect(existsSync(join(specsPath, 'books-oas', 'items.yml'))).toBe(true)
        expect(existsSync(join(specsPath, 'books-oas', 'contacts.yml'))).toBe(false)
    })

    test('leaves a folder with files it did not unpack alone', async () => {
        await mkdir(join(specsPath, 'books-oas'), { recursive: true })
        await writeFile(join(specsPath, 'books-oas', 'mine.yml'), 'x')

        expect(await installApiSpec(service, specsPath)).toMatchObject({ status: 'left-alone' })
        expect(existsSync(join(specsPath, 'books-oas', 'mine.yml'))).toBe(true)
    })

    test('fails without touching the installed spec when the download fails', async () => {
        await installApiSpec(service, specsPath)
        server.stop(true)
        server = Bun.serve({ port: 0, fetch: () => new Response('no', { status: 503 }) })
        service = { ...service, source: { kind: 'zip', url: `${server.url}x.zip` } }

        expect(await installApiSpec(service, specsPath)).toMatchObject({ status: 'failed', detail: expect.stringContaining('503') })
        expect(existsSync(join(specsPath, 'books-oas', 'contacts.yml'))).toBe(true)
    })

    test('fails on a broken archive, keeps the installed spec and leaves no staging folder', async () => {
        await installApiSpec(service, specsPath)
        archive = new TextEncoder().encode('not a zip archive')

        expect(await installApiSpec(service, specsPath)).toMatchObject({ status: 'failed' })
        expect(existsSync(join(specsPath, 'books-oas', 'contacts.yml'))).toBe(true)
        expect(existsSync(join(specsPath, 'books-oas.download'))).toBe(false)
    })

    test('unpacks an entry with ../ in its name inside the spec folder, not next to it', async () => {
        const dir = join(root, 'zip3')
        await mkdir(join(dir, 'inner'), { recursive: true })
        await writeFile(join(dir, 'escape.yml'), 'openapi: 3.0.0')
        Bun.spawnSync(['zip', '-q', '../out.zip', '../escape.yml'], { cwd: join(dir, 'inner') })
        archive = new Uint8Array(await Bun.file(join(dir, 'out.zip')).arrayBuffer())

        expect(await installApiSpec(service, specsPath)).toMatchObject({ status: 'installed' })
        expect(existsSync(join(specsPath, 'escape.yml'))).toBe(false)
        expect(existsSync(join(specsPath, 'books-oas', 'escape.yml'))).toBe(true)
    })
})

describe('updateApiDocs', () => {
    test('installs each spec and builds its docs, then reports both current; a failed spec gets no docs', async () => {
        const origin = await makeOrigin()
        await writeFile(join(origin, 'a.json'), JSON.stringify({ paths: { '/files': { post: { operationId: 'Create_File', summary: 'Create File' } } } }))
        git(origin, 'commit', '-q', '-am', 'spec')
        const demo: ApiDocsService = { name: 'demo', title: 'Demo', source: { kind: 'git', url: origin }, dirName: 'demo-oas', specPath: '.' }
        const broken: ApiDocsService = { name: 'broken', title: 'Broken', source: { kind: 'git', url: join(root, 'nope') }, dirName: 'broken-oas', specPath: '.' }

        const first = await updateApiDocs([demo, broken], specsPath)
        expect(first[0]).toEqual({ service: 'demo', install: { service: 'demo', status: 'installed' }, build: 'built' })
        expect(first[1]).toMatchObject({ service: 'broken', install: { status: 'failed' } })
        expect(first[1]!.build).toBeUndefined()

        expect((await updateApiDocs([demo], specsPath))[0]).toMatchObject({ install: { status: 'current' }, build: 'current' })
    })
})
