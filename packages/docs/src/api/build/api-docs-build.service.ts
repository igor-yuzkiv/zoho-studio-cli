import { existsSync } from 'node:fs'
import { mkdir, stat, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

import { resolveDocsPath } from '../../docs.config'
import { apiDocsFormatVersion, resolveApiDocsDataPath, resolveApiSpecPath } from '../api-docs.config'
import type { ApiDocsBuildStatus, ApiDocsData, ApiDocsService, ApiOperationEntry } from '../api-docs.types'
import { buildApiOperationCard } from './api-operation-card.builder'
import { asList, asNode, asText, loadSpecDocument, resolveSpecNode } from './api-spec-document.loader'

const httpMethods = ['get', 'post', 'put', 'patch', 'delete']
/** Zoho's markdown and request examples sit next to the CRM spec; they are not spec files. */
const skippedDirs = /(^|\/)(operations|examples|\.git)(\/|$)/

async function listSpecFiles(specPath: string): Promise<string[]> {
    const files = await Array.fromAsync(new Bun.Glob('**/*.{json,yaml,yml}').scan({ cwd: specPath, onlyFiles: true }))
    return files.filter((file) => !skippedDirs.test(file)).sort()
}

function firstLine(text: string, length: number): string {
    return (text.split('\n').find((line) => line.trim()) ?? '').trim().slice(0, length)
}

async function listOperations(service: ApiDocsService, specPath: string, files: string[]): Promise<ApiOperationEntry[]> {
    const entries: ApiOperationEntry[] = []

    for (const file of files) {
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

async function readData(dataPath: string): Promise<Partial<ApiDocsData> | undefined> {
    if (!existsSync(dataPath)) return undefined
    try {
        return (await Bun.file(dataPath).json()) as Partial<ApiDocsData>
    } catch {
        return undefined
    }
}

/**
 * Builds the data the commands read — every operation of the service, ready to print — unless the
 * data already matches the spec files and the current format.
 */
export async function buildApiDocs(service: ApiDocsService, docsPath = resolveDocsPath()): Promise<ApiDocsBuildStatus> {
    const specPath = resolveApiSpecPath(service, docsPath)
    const dataPath = resolveApiDocsDataPath(service, docsPath)
    const files = await listSpecFiles(specPath)
    const key = await fingerprint(specPath, files)

    const existing = await readData(dataPath)
    if (existing?.formatVersion === apiDocsFormatVersion && existing.fingerprint === key) return 'current'

    const operations = []
    for (const entry of await listOperations(service, specPath, files)) operations.push(await buildApiOperationCard(entry, specPath))
    // An empty result means the spec moved (a renamed version folder, say); keep the previous data instead.
    if (operations.length === 0) throw new Error(`No operations found in ${specPath}`)

    const data: ApiDocsData = { formatVersion: apiDocsFormatVersion, fingerprint: key, service: service.name, operations }
    await mkdir(dirname(dataPath), { recursive: true })
    await writeFile(dataPath, JSON.stringify(data))
    return 'built'
}
