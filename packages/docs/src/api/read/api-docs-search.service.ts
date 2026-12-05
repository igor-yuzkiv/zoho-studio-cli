import { existsSync } from 'node:fs'

import { resolveDocsPath } from '../../docs.config'
import { apiDocsFormatVersion, apiDocsServices, resolveApiDocsDataPath } from '../api-docs.config'
import type { ApiDocsData, ApiDocsService, ApiOperationCard, ApiOperationEntry } from '../api-docs.types'

export const apiSearchLimit = 10

interface ReadOptions {
    service?: string
    docsPath?: string
}

export interface ApiDocsServiceSummary {
    name: string
    title: string
    built: boolean
    operationCount: number
}

function notBuiltMessage(service: ApiDocsService): string {
    return `Agent docs for ${service.title} are not built: run "bun run setup" in the zoho-studio clone.`
}

/** The built data of one service; setup builds it, so a missing or outdated file names setup. */
export async function loadApiDocsData(service: ApiDocsService, docsPath = resolveDocsPath()): Promise<ApiDocsData> {
    const dataPath = resolveApiDocsDataPath(service, docsPath)
    if (!existsSync(dataPath)) throw new Error(notBuiltMessage(service))

    const data = (await Bun.file(dataPath).json()) as ApiDocsData
    if (data.formatVersion !== apiDocsFormatVersion) throw new Error(notBuiltMessage(service))
    return data
}

/** The services to read: the one asked for, or every service whose data is built. */
function selectServices(serviceName: string | undefined, docsPath: string): ApiDocsService[] {
    if (serviceName) {
        const service = apiDocsServices.find((candidate) => candidate.name === serviceName)
        if (!service) {
            throw new Error(`Unknown service "${serviceName}". Known: ${apiDocsServices.map((candidate) => candidate.name).join(', ')}.`)
        }
        return [service]
    }

    const built = apiDocsServices.filter((service) => existsSync(resolveApiDocsDataPath(service, docsPath)))
    if (!built.length) throw new Error('No agent docs of Zoho APIs are built: run "bun run setup" in the zoho-studio clone.')
    return built
}

function toEntry(card: ApiOperationCard): ApiOperationEntry {
    const { service, operationId, method, path, scopes, summary, file } = card
    return { service, operationId, method, path, scopes, summary, file }
}

/** Operations whose id, method, path, scopes or summary hold every word; matches in the id rank first, then in the summary. */
export async function searchApiOperations(words: string[], options: ReadOptions & { limit?: number } = {}): Promise<ApiOperationEntry[]> {
    const docsPath = options.docsPath ?? resolveDocsPath()
    const terms = words.map((word) => word.toLowerCase()).filter(Boolean)
    const scored: { score: number; entry: ApiOperationEntry }[] = []

    for (const service of selectServices(options.service, docsPath)) {
        for (const card of (await loadApiDocsData(service, docsPath)).operations) {
            const entry = toEntry(card)
            const id = entry.operationId.toLowerCase()
            const title = `${entry.operationId} ${entry.summary.split(' — ')[0]}`.toLowerCase()
            const all = `${entry.operationId} ${entry.method} ${entry.path} ${entry.scopes.join(' ')} ${entry.summary}`.toLowerCase()
            if (!terms.every((term) => all.includes(term))) continue

            const score = terms.reduce((sum, term) => sum + (id.includes(term) ? 2 : 0) + (title.includes(term) ? 2 : 0) + (all.includes(term) ? 1 : 0), 0)
            scored.push({ score, entry })
        }
    }

    return scored
        .sort((a, b) => b.score - a.score || a.entry.operationId.length - b.entry.operationId.length)
        .slice(0, options.limit ?? apiSearchLimit)
        .map(({ entry }) => entry)
}

/** The ready cards of the operations with this id. */
export async function findApiOperations(operationId: string, options: ReadOptions = {}): Promise<ApiOperationCard[]> {
    const docsPath = options.docsPath ?? resolveDocsPath()
    const found: ApiOperationCard[] = []
    for (const service of selectServices(options.service, docsPath)) {
        found.push(...(await loadApiDocsData(service, docsPath)).operations.filter((card) => card.operationId === operationId))
    }
    return found
}

/** Every operation of one service, in the order of its spec files. */
export async function listApiOperations(serviceName: string, options: { docsPath?: string } = {}): Promise<ApiOperationEntry[]> {
    const docsPath = options.docsPath ?? resolveDocsPath()
    const [service] = selectServices(serviceName, docsPath)
    return (await loadApiDocsData(service!, docsPath)).operations.map(toEntry)
}

/** Each service with whether its docs are built and usable, and how many operations they hold. */
export async function summarizeApiDocs(docsPath = resolveDocsPath()): Promise<ApiDocsServiceSummary[]> {
    const summaries: ApiDocsServiceSummary[] = []
    for (const service of apiDocsServices) {
        const data = await loadApiDocsData(service, docsPath).catch(() => undefined)
        summaries.push({ name: service.name, title: service.title, built: Boolean(data), operationCount: data?.operations.length ?? 0 })
    }
    return summaries
}
