import { afterEach, describe, expect, test } from 'bun:test'
import { readdir } from 'node:fs/promises'
import { join } from 'node:path'

import { silentPullProgress, writeArtifactJson } from '@zoho-studio/core'
import { pullWorkflowActions } from '@zoho-studio/zoho-crm/workflow-action'

import { startCrmStub, type CrmStub } from '../../../../support/crm-stub'

let crm: CrmStub | null = null

afterEach(async () => {
    await crm?.stop()
    crm = null
})

const fieldUpdate = { id: '4', name: 'Set status', module: { api_name: 'Leads' } }

describe('pullWorkflowActions with --id', () => {
    test('writes only the action with that id, in the folder of its type', async () => {
        crm = await startCrmStub(() => Response.json({ field_updates: [fieldUpdate] }))
        await writeArtifactJson(crm.projectPath, ['zoho-crm', 'workflow-actions', 'field-updates', 'Other.json'], { id: '9', name: 'Other' })

        const result = await pullWorkflowActions({ id: '4', type: 'field_updates' }, silentPullProgress)

        expect(result.removedPaths).toEqual([])
        expect((await readdir(join(crm.projectPath, 'data/zoho-crm/workflow-actions/field-updates'))).sort()).toEqual([
            'Other.json',
            'Set status.json',
        ])
    })

    test('--id without --type is refused before any request', async () => {
        crm = await startCrmStub(() => Response.json({}))

        await expect(pullWorkflowActions({ id: '4' }, silentPullProgress)).rejects.toThrow('--id needs --type')
        expect(crm.requests).toHaveLength(0)
    })

    test('refuses --id together with --module', async () => {
        crm = await startCrmStub(() => Response.json({}))

        await expect(pullWorkflowActions({ id: '4', type: 'field_updates', module: 'Leads' }, silentPullProgress)).rejects.toThrow(
            'either --id or --module'
        )
        expect(crm.requests).toHaveLength(0)
    })

    test('an id Zoho does not know fails', async () => {
        crm = await startCrmStub(() => new Response(null, { status: 204 }))

        await expect(pullWorkflowActions({ id: '404', type: 'field_updates' }, silentPullProgress)).rejects.toThrow(
            'field_updates action with id "404"'
        )
    })
})
