import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test'
import { readdir } from 'node:fs/promises'
import { join } from 'node:path'

import { listPullChangeRecords } from '@zoho-studio/core'

import { startCrmStub, type CrmStub } from '../../support/crm-stub'

const { pullWidgetsCommand } = await import('@/commands/zoho-crm/widgets')

let crm: CrmStub
let printed: string[]

beforeEach(() => {
    printed = []
    spyOn(console, 'log').mockImplementation((line: unknown) => printed.push(String(line)))
})

afterEach(async () => {
    await crm.stop()
})

describe('z-crm:widgets:pull', () => {
    test('writes a file per widget, prints the summary and records the pull', async () => {
        crm = await startCrmStub(() =>
            Response.json({
                crm_widgets: [
                    { widgets_id: '1', name: 'Card', api_name: 'Card', hosting: 'Internal' },
                    { widgets_id: '2', name: 'Dialer', api_name: null, hosting: 'External' },
                ],
            })
        )

        await pullWidgetsCommand.parseAsync([], { from: 'user' })

        expect(crm.requestedUrls.map((url) => url.pathname)).toEqual(['/crm/v7/settings/widgets'])
        expect((await readdir(join(crm.projectPath, 'data/zoho-crm/widgets'))).sort()).toEqual(['Card.json', 'Dialer.json'])
        expect(printed).toContain('Widgets saved: 2')

        const [record] = await listPullChangeRecords(crm.projectPath)
        expect(record?.changes[0]?.group).toBe('widgets')
        expect(record?.changes[0]?.added.map((item) => item.name).sort()).toEqual(['Card', 'Dialer'])
    })
})
