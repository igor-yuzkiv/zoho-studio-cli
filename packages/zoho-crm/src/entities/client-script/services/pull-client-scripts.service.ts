import { getProjectSettings } from '@zoho-studio/core'
import { openArtifactSnapshot, summarizeRemovedArtifacts } from '@zoho-studio/core'
import { createCommandLogger } from '@zoho-studio/core'
import type { PullProgress, PullResult } from '@zoho-studio/core'
import { delay, writeArtifactJson, writeArtifactText } from '@zoho-studio/core'
import { clientScriptsDirName, zohoCrmDirName } from '../../../zoho-crm.config'

import { getClientScriptPagesListRequest, getClientScriptSourceRequest, getClientScriptsListRequest } from '../api'
import type { ClientScript, ClientScriptPage } from '../client-script.types'
import {
    clientScriptPageMetadataFileName,
    resolvePageDirSegments,
    resolveScriptMetadataSegments,
    resolveScriptSourceSegments,
} from '../client-script.utils'

const delayBetweenPageRequestsMs = 300

type Failure = {
    subject: string
    message: string
}

export type PullClientScriptsOptions = { id?: string }

export async function pullClientScripts(progress: PullProgress, options: PullClientScriptsOptions = {}): Promise<PullResult> {
    const logger = await createCommandLogger('z-crm:client-scripts:pull')
    logger.info({ id: options.id ?? null }, 'Starting client scripts pull')

    const { projectPath } = await getProjectSettings()

    if (options.id !== undefined) {
        return pullSingleClientScript(projectPath, options.id)
    }

    let pages: ClientScriptPage[]

    try {
        pages = await getClientScriptPagesListRequest()
    } catch (error) {
        logger.error({ err: error }, 'Failed to fetch the client script pages list')
        throw error
    }

    logger.info({ total: pages.length }, 'Client script pages found')

    // The directory mirrors exactly what this pull returned, and what Zoho no longer has moves to data/.removed/.
    const snapshot = await openArtifactSnapshot(projectPath, [zohoCrmDirName, clientScriptsDirName])

    const pageDirSegments = resolvePageDirSegments(pages)
    const failed: Failure[] = []
    let scriptsFound = 0
    let sourcesDownloaded = 0

    progress.start(pages.length)

    try {
        for (const [index, page] of pages.entries()) {
            if (index > 0) {
                await delay(delayBetweenPageRequestsMs)
            }

            const dirSegments = pageDirSegments.get(page.id) ?? []
            const pageLabel = dirSegments.slice(2).join('/')

            progress.update(pageLabel)
            await snapshot.writeJson([...dirSegments, clientScriptPageMetadataFileName], page)

            let scripts: ClientScript[]

            try {
                scripts = await getClientScriptsListRequest(page.id)
            } catch (error) {
                snapshot.keep(dirSegments)
                failed.push({ subject: `page ${pageLabel}`, message: toMessage(error) })
                logger.error({ err: error, pageId: page.id }, 'Failed to fetch the client scripts of a page')
                progress.increment()
                continue
            }

            scriptsFound += scripts.length

            for (const script of scripts) {
                await snapshot.writeJson(resolveScriptMetadataSegments(dirSegments, script), script)

                try {
                    const hostingUrl = script.hosting?.url

                    if (!hostingUrl) {
                        throw new Error('Zoho returned no hosting url for the source')
                    }

                    const source = await getClientScriptSourceRequest(hostingUrl)
                    await snapshot.writeText(resolveScriptSourceSegments(dirSegments, script), source)
                    sourcesDownloaded += 1
                } catch (error) {
                    snapshot.keep(resolveScriptSourceSegments(dirSegments, script))
                    failed.push({
                        subject: `${pageLabel}/${script.name} (${script.id})`,
                        message: toMessage(error),
                    })
                    logger.error({ err: error, scriptId: script.id }, 'Failed to fetch client script source')
                }
            }

            progress.increment()
        }
    } finally {
        progress.stop()
    }

    logger.info(
        { pages: pages.length, scripts: scriptsFound, downloaded: sourcesDownloaded, failed: failed.length },
        'Client scripts pull finished'
    )

    const removedPaths = await snapshot.close()

    return {
        summary: [
            `Pages found: ${pages.length}`,
            `Scripts found: ${scriptsFound}`,
            `Source downloaded: ${sourcesDownloaded}`,
            `Failed: ${failed.length}`,
            ...failed.map((failure) => `  - ${failure.subject}: ${failure.message}`),
            ...summarizeRemovedArtifacts(removedPaths),
        ],
        failedCount: failed.length,
        removedPaths,
    }
}

/**
 * One script, its metadata and source. A script's folder is named after its page, and Zoho lists
 * scripts only per page, so the pages are walked until the one that holds the script.
 */
async function pullSingleClientScript(projectPath: string, id: string): Promise<PullResult> {
    try {
        const pages = await getClientScriptPagesListRequest()
        const pageDirSegments = resolvePageDirSegments(pages)

        for (const [index, page] of pages.entries()) {
            if (index > 0) {
                await delay(delayBetweenPageRequestsMs)
            }

            const script = (await getClientScriptsListRequest(page.id)).find((candidate) => candidate.id === id)

            if (!script) {
                continue
            }

            const hostingUrl = script.hosting?.url

            if (!hostingUrl) {
                throw new Error('Zoho returned no hosting url for the source')
            }

            const source = await getClientScriptSourceRequest(hostingUrl)
            const dirSegments = pageDirSegments.get(page.id) ?? []

            await writeArtifactJson(projectPath, resolveScriptMetadataSegments(dirSegments, script), script)
            await writeArtifactText(projectPath, resolveScriptSourceSegments(dirSegments, script), source)

            return { summary: [`Saved the client script ${dirSegments.slice(2).join('/')}/${script.name}`], failedCount: 0, removedPaths: [] }
        }
    } catch (error) {
        throw new Error(`Could not pull the client script with id "${id}": ${toMessage(error)}`, { cause: error })
    }

    throw new Error(`Could not pull the client script with id "${id}": no client script page of Zoho CRM holds it.`)
}

function toMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error)
}
