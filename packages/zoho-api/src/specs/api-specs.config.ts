import { join } from 'node:path'

import { resolveCredentialsHome } from '@zoho-studio/core'

import type { ApiSpecService } from './api-specs.types'

export const apiSpecsDirName = 'references'

/** Written next to an unpacked zip spec: the sha256 of the archive it came from. */
export const apiSpecArchiveHashFileName = '.zoho-studio-archive.sha256'

export const apiSpecServices: ApiSpecService[] = [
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

/** `~/.zoho-studio/references`, or under `ZOHO_STUDIO_HOME` when it is set. */
export function resolveApiSpecsPath(): string {
    return join(resolveCredentialsHome(), apiSpecsDirName)
}

export function resolveApiSpecPath(service: ApiSpecService, specsPath = resolveApiSpecsPath()): string {
    return join(specsPath, service.dirName, service.specPath)
}

export function findApiSpecService(name: string): ApiSpecService | undefined {
    return apiSpecServices.find((service) => service.name === name)
}
