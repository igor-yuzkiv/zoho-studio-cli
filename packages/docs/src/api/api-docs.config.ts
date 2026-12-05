import { join } from 'node:path'

import { docsDataDirName, resolveDocsPath } from '../docs.config'
import type { ApiDocsService } from './api-docs.types'

/** Raised whenever the shape of the built data changes, so data built by an older setup is built again. */
export const apiDocsFormatVersion = 1

/** Written next to an unpacked zip spec: the sha256 of the archive it came from. */
export const apiSpecArchiveHashFileName = '.zoho-studio-archive.sha256'

export const apiDocsServices: ApiDocsService[] = [
    { name: 'crm', title: 'Zoho CRM', source: { kind: 'git', url: 'https://github.com/zoho/crm-oas' }, dirName: 'crm-oas', specPath: 'v8.0' },
    { name: 'desk', title: 'Zoho Desk', source: { kind: 'git', url: 'https://github.com/zoho/zohodesk-oas' }, dirName: 'zohodesk-oas', specPath: 'v1.0' },
    {
        name: 'workdrive',
        title: 'Zoho WorkDrive',
        source: { kind: 'git', url: 'https://github.com/zoho/zohoworkdrive-oas' },
        dirName: 'zohoworkdrive-oas',
        specPath: 'v1.0',
    },
    {
        name: 'books',
        title: 'Zoho Books',
        source: { kind: 'zip', url: 'https://www.zoho.com/books/api/v3/openapi-all.zip' },
        dirName: 'books-oas',
        specPath: '.',
    },
    {
        name: 'inventory',
        title: 'Zoho Inventory',
        source: { kind: 'zip', url: 'https://www.zoho.com/inventory/api/v1/openapi-all.zip' },
        dirName: 'inventory-oas',
        specPath: '.',
    },
]

export function resolveApiSpecPath(service: ApiDocsService, docsPath = resolveDocsPath()): string {
    return join(docsPath, service.dirName, service.specPath)
}

export function resolveApiDocsDataPath(service: ApiDocsService, docsPath = resolveDocsPath()): string {
    return join(docsPath, docsDataDirName, 'api', `${service.name}.json`)
}

export function findApiDocsService(name: string): ApiDocsService | undefined {
    return apiDocsServices.find((service) => service.name === name)
}
