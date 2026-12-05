import { existsSync } from 'node:fs'
import { mkdir, readdir, readFile, realpath, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { resolveDocsPath } from '../../docs.config'
import { apiSpecArchiveHashFileName } from '../api-docs.config'
import type { ApiDocsService, ApiSpecInstallResult } from '../api-docs.types'

function run(command: string[], cwd?: string): { ok: boolean; output: string } {
    const result = Bun.spawnSync(command, { cwd, stdout: 'pipe', stderr: 'pipe' })
    return { ok: result.exitCode === 0, output: `${result.stdout.toString()}${result.stderr.toString()}`.trim() }
}

async function isEmptyDir(path: string): Promise<boolean> {
    return (await readdir(path)).length === 0
}

function sameRemote(left: string, right: string): boolean {
    const normalize = (url: string) => url.trim().replace(/\/+$/, '').replace(/\.git$/, '')
    return normalize(left) === normalize(right)
}

async function installGitSpec(service: ApiDocsService, url: string, targetPath: string): Promise<ApiSpecInstallResult> {
    if (!existsSync(targetPath) || (await isEmptyDir(targetPath))) {
        const clone = run(['git', 'clone', '--quiet', '--depth', '1', url, targetPath])
        return clone.ok ? { service: service.name, status: 'installed' } : { service: service.name, status: 'failed', detail: clone.output }
    }

    const topLevel = run(['git', 'rev-parse', '--show-toplevel'], targetPath)
    if (!topLevel.ok || (await realpath(topLevel.output)) !== (await realpath(targetPath))) {
        return { service: service.name, status: 'left-alone', detail: `${targetPath} is not a git clone of ${url}` }
    }

    const origin = run(['git', 'remote', 'get-url', 'origin'], targetPath)
    if (!origin.ok || !sameRemote(origin.output, url)) {
        return { service: service.name, status: 'left-alone', detail: `${targetPath} is a clone of ${origin.output || 'no origin'}, not of ${url}` }
    }

    const before = run(['git', 'rev-parse', 'HEAD'], targetPath).output
    const pull = run(['git', 'pull', '--quiet', '--ff-only'], targetPath)
    if (!pull.ok) {
        return { service: service.name, status: 'failed', detail: pull.output }
    }

    const after = run(['git', 'rev-parse', 'HEAD'], targetPath).output
    return { service: service.name, status: before === after ? 'current' : 'updated' }
}

async function installZipSpec(service: ApiDocsService, url: string, targetPath: string): Promise<ApiSpecInstallResult> {
    const hashPath = join(targetPath, apiSpecArchiveHashFileName)
    const exists = existsSync(targetPath) && !(await isEmptyDir(targetPath))

    if (exists && !existsSync(hashPath)) {
        return { service: service.name, status: 'left-alone', detail: `${targetPath} holds files zoho-studio did not unpack` }
    }

    const response = await fetch(url)
    if (!response.ok) {
        return { service: service.name, status: 'failed', detail: `${url} answered ${response.status}` }
    }

    const archive = new Uint8Array(await response.arrayBuffer())
    const hash = new Bun.CryptoHasher('sha256').update(archive).digest('hex')

    if (exists && (await readFile(hashPath, 'utf8')).trim() === hash) {
        return { service: service.name, status: 'current' }
    }

    // Unpack next to the target and swap, so a failed unpack leaves the previous spec in place.
    const stagingPath = `${targetPath}.download`
    const previousPath = `${targetPath}.previous`
    await rm(stagingPath, { recursive: true, force: true })
    await mkdir(stagingPath, { recursive: true })
    const archivePath = join(stagingPath, 'archive.zip')
    await writeFile(archivePath, archive)

    const unzip = run(['unzip', '-q', '-o', archivePath, '-d', stagingPath])
    await rm(archivePath, { force: true })
    if (!unzip.ok) {
        await rm(stagingPath, { recursive: true, force: true })
        return { service: service.name, status: 'failed', detail: unzip.output }
    }

    await writeFile(join(stagingPath, apiSpecArchiveHashFileName), `${hash}\n`)
    await rm(previousPath, { recursive: true, force: true })
    if (existsSync(targetPath)) await rename(targetPath, previousPath)
    await rename(stagingPath, targetPath)
    await rm(previousPath, { recursive: true, force: true })

    return { service: service.name, status: exists ? 'updated' : 'installed' }
}

/** Installs a spec, or brings it up to date; a folder in an unexpected state is left as it is. */
export async function installApiSpec(service: ApiDocsService, docsPath = resolveDocsPath()): Promise<ApiSpecInstallResult> {
    const targetPath = join(docsPath, service.dirName)
    await mkdir(docsPath, { recursive: true })

    try {
        return service.source.kind === 'git'
            ? await installGitSpec(service, service.source.url, targetPath)
            : await installZipSpec(service, service.source.url, targetPath)
    } catch (error) {
        return { service: service.name, status: 'failed', detail: error instanceof Error ? error.message : String(error) }
    }
}
