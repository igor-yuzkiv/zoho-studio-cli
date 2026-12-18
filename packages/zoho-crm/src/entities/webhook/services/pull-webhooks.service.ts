import { getProjectSettings } from '@zoho-studio/core'
import { describeRequestError } from '../../../api'
import { openArtifactSnapshot, pullSingleArtifact, resolveArtifactFileName, sortForStableFileNames, summarizeRemovedArtifacts } from '@zoho-studio/core'
import { createCommandLogger } from '@zoho-studio/core'
import type { PullProgress, PullResult } from '@zoho-studio/core'
import { delay } from '@zoho-studio/core'
import { webhooksDirName, zohoCrmDirName } from '../../../zoho-crm.config'

import { getWebhookRequest, getWebhooksListRequest } from '../api'
import type { ZohoWebhook } from '../webhook.types'

const delayBetweenWebhookRequestsMs = 300

type FailedWebhook = {
    name: string
    message: string
}

export type PullWebhooksOptions = { id?: string }

export async function pullWebhooks(progress: PullProgress, options: PullWebhooksOptions = {}): Promise<PullResult> {
    const logger = await createCommandLogger('z-crm:webhooks:pull')
    logger.info({ id: options.id ?? null }, 'Starting webhooks pull')

    const { projectPath } = await getProjectSettings()

    if (options.id !== undefined) {
        return pullSingleArtifact({
            projectPath,
            segments: [zohoCrmDirName, webhooksDirName],
            id: options.id,
            label: 'webhook',
            fetch: getWebhookRequest,
            describeError: describeRequestError,
        })
    }

    let webhooks: ZohoWebhook[]

    try {
        webhooks = sortForStableFileNames(await getWebhooksListRequest())
    } catch (error) {
        logger.error({ err: error }, 'Failed to fetch the webhooks list')
        throw new Error(describeRequestError(error), { cause: error })
    }

    logger.info({ total: webhooks.length }, 'Webhooks found')

    const snapshot = await openArtifactSnapshot(projectPath, [zohoCrmDirName, webhooksDirName])

    const takenFileNames = new Set<string>()
    const failed: FailedWebhook[] = []
    let savedWebhooks = 0

    progress.start(webhooks.length)

    try {
        for (const [index, webhook] of webhooks.entries()) {
            if (index > 0) {
                await delay(delayBetweenWebhookRequestsMs)
            }

            progress.update(webhook.name)

            const fileName = resolveArtifactFileName(webhook.name, webhook.id, takenFileNames)
            takenFileNames.add(fileName)

            try {
                // The list carries no body, headers, or authentication, so the full record is
                // fetched per webhook.
                const details = await getWebhookRequest(webhook.id)

                await snapshot.writeJson([zohoCrmDirName, webhooksDirName, fileName], details)

                savedWebhooks += 1
            } catch (error) {
                snapshot.keep([zohoCrmDirName, webhooksDirName, fileName])
                failed.push({ name: webhook.name, message: describeRequestError(error) })
                logger.error({ err: error, webhook: webhook.name }, 'Failed to pull a webhook')
            }

            progress.increment()
        }
    } finally {
        progress.stop()
    }

    logger.info({ total: webhooks.length, saved: savedWebhooks, failed: failed.length }, 'Webhooks pull finished')

    const removedPaths = await snapshot.close()

    return {
        summary: [
            `Webhooks found: ${webhooks.length}`,
            `Webhooks saved: ${savedWebhooks}`,
            `Webhooks failed: ${failed.length}`,
            ...failed.map((failure) => `  - ${failure.name}: ${failure.message}`),
            ...summarizeRemovedArtifacts(removedPaths),
        ],
        failedCount: failed.length,
        removedPaths,
    }
}
