import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { createTempProject, removeTempProject } from '../../support/temp-project'

const { makeWidgetCommand } = await import('@/commands/zoho-crm/widgets')

let projectPath: string
let printed: string[]

beforeEach(async () => {
    projectPath = await createTempProject()
    printed = []
    spyOn(console, 'log').mockImplementation((line: unknown) => printed.push(String(line)))
})

afterEach(async () => {
    ;(console.log as unknown as { mockRestore: () => void }).mockRestore()
    await removeTempProject(projectPath)
})

function run(...args: string[]) {
    return makeWidgetCommand.parseAsync(args, { from: 'user' })
}

describe('z-crm:widgets:make', () => {
    test('creates a widget that runs as is, with a Playwright config', async () => {
        await run(
            '--name=card',
            '--url=http://127.0.0.1:5000/app/widget.html',
            '--location=Custom Button',
            '--module=Deals',
            '--source=../card-widget/app',
            '--run=npm run dev'
        )

        expect(printed).toEqual([
            'Created src/zoho-crm/widgets/card/widget.json',
            'Created src/zoho-crm/widgets/card/testing/scenarios/default.ts',
            'Created src/zoho-crm/widgets/card/testing/mocks/record.ts',
            'Created src/zoho-crm/widgets/card/testing/tests/card.spec.ts',
            'Created playwright.config.ts',
        ])
        expect(await Bun.file(join(projectPath, 'widgets/card/widget.json')).exists()).toBe(false)
        expect(JSON.parse(await readFile(join(projectPath, 'src/zoho-crm/widgets/card/widget.json'), 'utf8'))).toEqual({
            url: 'http://127.0.0.1:5000/app/widget.html',
            location: 'Custom Button',
            defaultScenario: 'default',
            source: '../card-widget/app',
            run: { command: 'npm run dev' },
        })
        const scenario = await readFile(join(projectPath, 'src/zoho-crm/widgets/card/testing/scenarios/default.ts'), 'utf8')
        expect(scenario).toContain("pageLoad: { Entity: 'Deals', EntityId: '1000000000001' }")
        expect(scenario).toContain("use: ['record']")
        const mocks = await readFile(join(projectPath, 'src/zoho-crm/widgets/card/testing/mocks/record.ts'), 'utf8')
        expect(mocks).toContain("'API.getRecord': { data: [{ id: '1000000000001' }] }")
        expect(mocks).toContain("// 'ZRC.get': { $response: { status: 204, headers: {}, data: null } },")
        expect(mocks).toContain("// 'ZRC.post': { $reject: { error: {}, request: {}, response: { status: 400")
        expect(await readFile(join(projectPath, 'src/zoho-crm/widgets/card/testing/tests/card.spec.ts'), 'utf8')).toContain(
            'const test = base.extend<WidgetFixtures<FrameLocator>>(widgetFixtures())'
        )
        const config = await readFile(join(projectPath, 'playwright.config.ts'), 'utf8')
        expect(config).toContain("testMatch: '**/testing/tests/**/*.spec.ts'")
        expect(config).toContain("video: 'retain-on-failure'")
    })

    test('lists every location in its help', () => {
        const help = makeWidgetCommand.helpInformation()

        for (const location of ['Dashboard', 'Web Tab', 'Custom Related List', 'Blueprint']) {
            expect(help).toContain(location)
        }
    })

    test('refuses a name that is taken and keeps an existing Playwright config', async () => {
        await run('--name=card', '--url=http://127.0.0.1:5000/')

        await expect(run('--name=card', '--url=http://127.0.0.1:5000/')).rejects.toThrow(
            'Widget "card" already exists in src/zoho-crm/widgets/card.'
        )

        printed = []
        await run('--name=other', '--url=http://127.0.0.1:5001/')
        expect(printed).not.toContain('Created playwright.config.ts')
    })

    test('rejects an address that is not http(s)', async () => {
        await expect(run('--name=card', '--url=widget.html')).rejects.toThrow('"url" must be the http(s) address')
    })
})
