import { resolveDocsPath } from '../docs.config'
import { apiDocsServices } from './api-docs.config'
import type { ApiDocsService, ApiDocsUpdateResult } from './api-docs.types'
import { buildApiDocs } from './build/api-docs-build.service'
import { installApiSpec } from './install/api-spec-install.service'

/** Installs or updates each spec, then builds its data; a service whose spec failed keeps its previous data. */
export async function updateApiDocs(services: ApiDocsService[] = apiDocsServices, docsPath = resolveDocsPath()): Promise<ApiDocsUpdateResult[]> {
    const results: ApiDocsUpdateResult[] = []

    for (const service of services) {
        const install = await installApiSpec(service, docsPath)
        if (install.status === 'failed' || install.status === 'left-alone') {
            results.push({ service: service.name, install })
            continue
        }

        try {
            results.push({ service: service.name, install, build: await buildApiDocs(service, docsPath) })
        } catch (error) {
            results.push({ service: service.name, install, build: 'failed', detail: error instanceof Error ? error.message : String(error) })
        }
    }

    return results
}
