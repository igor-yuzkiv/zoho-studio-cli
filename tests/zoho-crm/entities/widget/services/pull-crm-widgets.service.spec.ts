import { afterEach, describe, expect, test } from 'bun:test'
import { readdir } from 'node:fs/promises'
import { join } from 'node:path'

import {
    createRunContext,
    finishPullRun,
    listPullChangeRecords,
    silentPullProgress,
    trackPullChanges,
    writeArtifactJson,
} from '@zoho-studio/core'
import { crmArtifactGroups } from '@zoho-studio/zoho-crm'
import { getCrmWidgetsListRequest, pullCrmWidgets } from '@zoho-studio/zoho-crm/widget'

import { startCrmStub, type CrmStub } from '../../../../support/crm-stub'

let crm: CrmStub | null = null

afterEach(async () => {
    await crm?.stop()
    crm = null
})

const workDrive = {
    widgets_id: '1001',
    name: 'WorkDrive Related List',
    api_name: 'WorkDriveRelatedList',
    type: 'related_list',
    source: 'crm',
    hosting: 'Internal',
    version: 4,
    associated_places: [{ name: 'RELATED_LIST', id: '77' }],
}

const dialer = { widgets_id: '1002', name: 'Dialer', api_name: null, type: 'telephony', source: 'extension', hosting: 'External' }

function answerWith(widgets: unknown[] | null) {
    return (request: Request): Response => {
        if (!new URL(request.url).pathname.endsWith('/settings/widgets')) {
            return new Response('unexpected', { status: 404 })
        }

        return widgets === null ? new Response(null, { status: 204 }) : Response.json({ crm_widgets: widgets })
    }
}

function widgetsDir(projectPath: string): string {
    return join(projectPath, 'data', 'zoho-crm', 'widgets')
}

async function listWidgetFiles(projectPath: string): Promise<string[]> {
    return (await readdir(widgetsDir(projectPath)).catch(() => [])).sort()
}

describe('getCrmWidgetsListRequest', () => {
    test('asks v7 whatever API version the project uses', async () => {
        crm = await startCrmStub(answerWith([workDrive]))

        expect(await getCrmWidgetsListRequest()).toEqual([workDrive])
        expect(crm.requestedUrls.map((url) => url.pathname)).toEqual(['/crm/v7/settings/widgets'])
    })

    test('returns no widgets for an empty answer', async () => {
        crm = await startCrmStub(answerWith(null))

        expect(await getCrmWidgetsListRequest()).toEqual([])
    })
})

describe('pullCrmWidgets', () => {
    test('saves each widget whole, named by api_name and by name without it', async () => {
        crm = await startCrmStub(answerWith([workDrive, dialer]))

        const result = await pullCrmWidgets(silentPullProgress)

        expect(result.failures).toHaveLength(0)
        expect(await listWidgetFiles(crm.projectPath)).toEqual(['Dialer.json', 'WorkDriveRelatedList.json'])
        expect(await Bun.file(join(widgetsDir(crm.projectPath), 'WorkDriveRelatedList.json')).json()).toEqual(workDrive)
    })

    test('gives the second widget of one name its id', async () => {
        crm = await startCrmStub(answerWith([dialer, { ...dialer, widgets_id: '1003' }]))

        await pullCrmWidgets(silentPullProgress)

        expect(await listWidgetFiles(crm.projectPath)).toEqual(['Dialer.1003.json', 'Dialer.json'])
    })

    test('writes nothing and fails nothing when Zoho has no widgets', async () => {
        crm = await startCrmStub(answerWith(null))

        const result = await pullCrmWidgets(silentPullProgress)

        expect(result.failures).toHaveLength(0)
        expect(await listWidgetFiles(crm.projectPath)).toEqual([])
    })

    test('moves the file of a widget gone from Zoho to data/.removed and records the change', async () => {
        let widgets: unknown[] = [workDrive, dialer]
        crm = await startCrmStub((request) => answerWith(widgets)(request))
        const projectPath = crm.projectPath

        await pullCrmWidgets(silentPullProgress)
        widgets = [workDrive]

        const run = createRunContext('cli', 'z-crm:widgets:pull')
        const tracked = await trackPullChanges(
            { projectPath, run, group: crmArtifactGroups.widgets },
            () => pullCrmWidgets(silentPullProgress)
        )

        expect(await listWidgetFiles(projectPath)).toEqual(['WorkDriveRelatedList.json'])
        expect(tracked.result!.removedPaths).toHaveLength(1)
        expect(tracked.result!.removedPaths[0]).toMatch(/^\.removed\/.+\/zoho-crm\/widgets\/Dialer\.json$/)
        expect(await Bun.file(join(projectPath, 'data', tracked.result!.removedPaths[0]!)).exists()).toBe(true)
        expect((await finishPullRun(run))?.changes).toEqual([
            {
                group: 'widgets',
                label: 'Widgets',
                status: 'done',
                errors: [],
                added: [],
                changed: [],
                removed: [{ name: 'Dialer', path: 'zoho-crm/widgets/Dialer.json' }],
            },
        ])
        expect(await listPullChangeRecords(projectPath)).toHaveLength(1)
    })
})

describe('pullCrmWidgets with --id', () => {
    test('writes only the widget with that widgets_id and keeps its file name', async () => {
        crm = await startCrmStub(answerWith([workDrive, dialer]))
        await writeArtifactJson(crm.projectPath, ['zoho-crm', 'widgets', 'Renamed.json'], { widgets_id: '1002' })

        const result = await pullCrmWidgets(silentPullProgress, { id: '1002' })

        expect(result.removedPaths).toEqual([])
        expect(await readdir(join(crm.projectPath, 'data/zoho-crm/widgets'))).toEqual(['Renamed.json'])
        expect(await Bun.file(join(crm.projectPath, 'data/zoho-crm/widgets/Renamed.json')).json()).toEqual(dialer)
    })

    test('an id Zoho does not know fails', async () => {
        crm = await startCrmStub(answerWith([workDrive]))

        await expect(pullCrmWidgets(silentPullProgress, { id: '404' })).rejects.toThrow('widget with id "404"')
    })
})

