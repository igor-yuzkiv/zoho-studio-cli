import { existsSync } from 'node:fs'
import { mkdir, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { asList, asNode, asText, loadSpecDocument, resolveSpecNode } from './api-spec-document.loader'
import { apiSpecServices, resolveApiSpecPath, resolveApiSpecsPath } from './api-specs.config'
import type { ApiOperationEntry, ApiSpecService } from './api-specs.types'

const httpMethods = ['get', 'post', 'put', 'patch', 'delete']
const indexDirName = '.index'
/** Zoho's markdown and request examples sit next to the CRM spec; they are not spec files. */
const skippedDirs = /(^|\/)(operations|examples|\.git)(\/|$)/

export async function listSpecFiles(specPath: string): Promise<string[]> {
    const files = await Array.fromAsync(new Bun.Glob('**/*.{json,yaml,yml}').scan({ cwd: specPath, onlyFiles: true }))
    return files.filter((file) => !skippedDirs.test(file)).sort()
}

function firstLine(text: string, length: number): string {
    return (text.split('\n').find((line) => line.trim()) ?? '').trim().slice(0, length)
}

export async function buildApiSpecIndex(service: ApiSpecService, specPath: string): Promise<ApiOperationEntry[]> {
    const entries: ApiOperationEntry[] = []

    for (const file of await listSpecFiles(specPath)) {
        const filePath = join(specPath, file)
        let document: Record<string, unknown>
        try {
            document = asNode(await loadSpecDocument(filePath))
        } catch {
            continue
        }

        const documentSecurity = asList(document.security)
        for (const [path, pathItem] of Object.entries(asNode(document.paths))) {
            const { node: operations } = await resolveSpecNode(pathItem, filePath)

            for (const method of httpMethods) {
                const operation = asNode(operations[method])
                if (!Object.keys(operation).length) continue

                const security = Array.isArray(operation.security) ? operation.security : documentSecurity
                const scopes = [...new Set(security.flatMap((requirement) => Object.values(asNode(requirement)).flatMap(asList).map(String)))].sort()
                const summary = [asText(operation.summary), firstLine(asText(operation.description), 200)].filter(Boolean).join(' — ')

                entries.push({
                    service: service.name,
                    operationId: asText(operation.operationId) || `${method.toUpperCase()} ${path}`,
                    method: method.toUpperCase(),
                    path,
                    scopes,
                    summary: summary.replace(/\s+/g, ' '),
                    file,
                })
            }
        }
    }

    return entries
}

async function fingerprint(specPath: string, files: string[]): Promise<string> {
    const hasher = new Bun.CryptoHasher('sha256')
    for (const file of files) {
        const info = await stat(join(specPath, file))
        hasher.update(`${file}:${info.size}:${info.mtimeMs}\n`)
    }
    return hasher.digest('hex')
}

/** The index of one service, read from its cache while the spec files are unchanged. */
export async function loadApiSpecIndex(service: ApiSpecService, specsPath = resolveApiSpecsPath()): Promise<ApiOperationEntry[]> {
    const specPath = resolveApiSpecPath(service, specsPath)
    const cachePath = join(specsPath, indexDirName, `${service.name}.json`)
    const key = await fingerprint(specPath, await listSpecFiles(specPath))

    if (existsSync(cachePath)) {
        const cached = (await Bun.file(cachePath).json()) as { key: string; entries: ApiOperationEntry[] }
        if (cached.key === key) return cached.entries
    }

    const entries = await buildApiSpecIndex(service, specPath)
    await mkdir(join(specsPath, indexDirName), { recursive: true })
    await writeFile(cachePath, JSON.stringify({ key, entries }))
    return entries
}

export function isApiSpecInstalled(service: ApiSpecService, specsPath = resolveApiSpecsPath()): boolean {
    return existsSync(resolveApiSpecPath(service, specsPath))
}

export function apiSpecInstallHint(service: ApiSpecService): string {
    return `The ${service.title} spec is not installed: run "bun run api-specs --service ${service.name}" in the zoho-studio clone.`
}

/** The services to look in: the one asked for, or every installed one. */
export function selectApiSpecServices(serviceName: string | undefined, specsPath = resolveApiSpecsPath()): ApiSpecService[] {
    if (serviceName) {
        const service = apiSpecServices.find((candidate) => candidate.name === serviceName)
        if (!service) {
            throw new Error(`Unknown service "${serviceName}". Known: ${apiSpecServices.map((candidate) => candidate.name).join(', ')}.`)
        }
        if (!isApiSpecInstalled(service, specsPath)) throw new Error(apiSpecInstallHint(service))
        return [service]
    }

    const installed = apiSpecServices.filter((service) => isApiSpecInstalled(service, specsPath))
    if (!installed.length) {
        throw new Error('No Zoho API spec is installed: run "bun run api-specs" in the zoho-studio clone.')
    }
    return installed
}

export const apiSearchLimit = 10

/** Operations whose id, method, path, scopes or summary hold every word; matches in the id rank first, then in the summary. */
export async function searchApiOperations(
    words: string[],
    options: { service?: string; specsPath?: string } = {}
): Promise<ApiOperationEntry[]> {
    const specsPath = options.specsPath ?? resolveApiSpecsPath()
    const terms = words.map((word) => word.toLowerCase()).filter(Boolean)
    const scored: { score: number; entry: ApiOperationEntry }[] = []

    for (const service of selectApiSpecServices(options.service, specsPath)) {
        for (const entry of await loadApiSpecIndex(service, specsPath)) {
            const title = `${entry.operationId} ${entry.summary.split(' — ')[0]}`.toLowerCase()
            const all = `${entry.operationId} ${entry.method} ${entry.path} ${entry.scopes.join(' ')} ${entry.summary}`.toLowerCase()
            if (!terms.every((term) => all.includes(term))) continue

            const id = entry.operationId.toLowerCase()
            const score = terms.reduce((sum, term) => sum + (id.includes(term) ? 2 : 0) + (title.includes(term) ? 2 : 0) + (all.includes(term) ? 1 : 0), 0)
            scored.push({ score, entry })
        }
    }

    return scored
        .sort((a, b) => b.score - a.score || a.entry.operationId.length - b.entry.operationId.length)
        .slice(0, apiSearchLimit)
        .map(({ entry }) => entry)
}

export async function findApiOperations(
    operationId: string,
    options: { service?: string; specsPath?: string } = {}
): Promise<ApiOperationEntry[]> {
    const specsPath = options.specsPath ?? resolveApiSpecsPath()
    const found: ApiOperationEntry[] = []
    for (const service of selectApiSpecServices(options.service, specsPath)) {
        found.push(...(await loadApiSpecIndex(service, specsPath)).filter((entry) => entry.operationId === operationId))
    }
    return found
}
