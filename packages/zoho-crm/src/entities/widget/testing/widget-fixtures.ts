import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import type { FrameLocator, TestType } from '@playwright/test'

// Playwright runs this file in Node, not Bun: it may import only node: modules and types.

// The parts of Playwright's Page and TestInfo the fixture uses. The package is linked into a project
// from the zoho-studio clone, so its own import of Playwright's types resolves to the clone's copy:
// a Page of the project's version would not match it. Described here by shape, any version fits.
export interface WidgetFixturePage {
    goto(url: string): Promise<unknown>
    waitForFunction(expression: string, arg: undefined, options: { timeout: number }): Promise<unknown>
    evaluate<T>(expression: string): Promise<T>
    frameLocator(selector: string): unknown
    screenshot(options: { path: string; fullPage: boolean }): Promise<unknown>
}

export interface WidgetFixtureTestInfo {
    titlePath: string[]
}

/**
 * Where a run of a test writes `calls.json` and its screenshots. Spelled out because this file cannot
 * import the resolver the CLI uses; `widget-fixtures.spec.ts` keeps the two equal.
 */
export function resolveWidgetResultsDirPath(projectPath: string, widgetName: string, runName: string): string {
    return join(projectPath, 'widgets', 'zoho-crm', widgetName, 'results', runName)
}

/** Where `z-crm:widgets:serve` listens unless told otherwise; the Playwright config starts it there. */
export const defaultWidgetEmulatorUrl = 'http://127.0.0.1:4610'

export interface WidgetCallRecord {
    at: string
    method: string
    args: Record<string, unknown>
    ok: boolean
    response?: unknown
    error?: unknown
}

export interface WidgetPage<TFrame = FrameLocator> {
    /**
     * Opens the widget in a fresh emulator session, so its call log is its own. `use` names files in
     * `testing/mocks/` and `mocks` are inline data; both replace the scenario's mocks of the same key
     * for this test, `mocks` last. `{ $reject: value }` rejects.
     */
    open(options: WidgetOpenOptions): Promise<void>
    /** The widget itself, inside the harness page — a Playwright `FrameLocator` of the project's version. */
    readonly frame: TFrame
    calls(): Promise<WidgetCallRecord[]>
    waitForCall(method: string, options?: { timeout?: number }): Promise<WidgetCallRecord>
    emit(name: string, data?: unknown): Promise<void>
    screenshot(name: string): Promise<string>
    readonly resultsDir: string
}

export interface WidgetOpenOptions {
    widget: string
    scenario?: string
    use?: string[]
    mocks?: Record<string, unknown>
}

export interface WidgetFixtureOptions {
    emulatorUrl?: string
    projectPath?: string
}

/** `TFrame` is `FrameLocator` of the project's own Playwright, so `expect` of that version takes its locators. */
export interface WidgetFixtures<TFrame = FrameLocator> {
    widgetPage: WidgetPage<TFrame>
}

/**
 * The `widgetPage` fixture for the project's own Playwright `test`:
 * `const test = base.extend<WidgetFixtures<FrameLocator>>(widgetFixtures())`, with `FrameLocator` from `@playwright/test`. `extend` of the project's Playwright
 * types it, so the fixture fits whatever Playwright version the project has.
 */
export function widgetFixtures<TFrame = FrameLocator>(options: WidgetFixtureOptions = {}) {
    const emulatorUrl = (
        options.emulatorUrl ??
        process.env.ZOHO_STUDIO_WIDGETS_URL ??
        defaultWidgetEmulatorUrl
    ).replace(/\/$/, '')
    const projectPath = options.projectPath ?? process.cwd()

    return {
        widgetPage: async (
            { page }: { page: WidgetFixturePage },
            use: (value: WidgetPage<TFrame>) => Promise<void>,
            testInfo: WidgetFixtureTestInfo
        ) => {
            const widgetPage = createWidgetPage(page, testInfo, emulatorUrl, projectPath)
            await use(widgetPage as WidgetPage<TFrame>)
            await widgetPage.finish()
        },
    }
}

/**
 * Adds `widgetPage` to the project's own Playwright `test`. Its types match only when the project's
 * Playwright is the version of the zoho-studio clone; `widgetFixtures()` fits any version.
 */
export function createWidgetFixtures<TArgs extends object, TWorker extends object>(
    test: TestType<TArgs, TWorker>,
    options: WidgetFixtureOptions = {}
): TestType<TArgs & WidgetFixtures, TWorker> {
    return test.extend(widgetFixtures(options) as never) as unknown as TestType<TArgs & WidgetFixtures, TWorker>
}

function createWidgetPage(page: WidgetFixturePage, testInfo: WidgetFixtureTestInfo, emulatorUrl: string, projectPath: string) {
    let session: { id: string; widget: string; url: string } | null = null
    let resultsDir = ''

    const requireSession = () => {
        if (!session) throw new Error('Call widgetPage.open({ widget }) first.')
        return session
    }

    const api = async <T>(path: string, init?: RequestInit): Promise<T> => {
        const response = await fetch(`${emulatorUrl}${path}`, init).catch((error) => {
            throw new Error(
                `Zoho Studio widget emulator is not reachable at ${emulatorUrl} (${error.message}). ` +
                    'Start it with "zoho-studio z-crm:widgets:serve" or through webServer in playwright.config.ts.'
            )
        })
        const text = await response.text()
        const body = text ? JSON.parse(text) : null

        if (!response.ok) throw new Error(body?.error ?? `Emulator answered ${response.status}`)

        return body as T
    }

    const widgetPage = {
        get frame() {
            return page.frameLocator('#widget')
        },
        get resultsDir() {
            return resultsDir
        },
        async open({ widget, scenario, use, mocks }: WidgetOpenOptions) {
            session = await api('/api/sessions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ widget, scenario, use, mocks }),
            })
            resultsDir = resolveWidgetResultsDirPath(projectPath, widget, toRunName(testInfo))
            await page.goto(session!.url)
            await page.waitForFunction(
                'window.__zohoStudio && (window.__zohoStudio.ready || window.__zohoStudio.error)',
                undefined,
                { timeout: 15_000 }
            )

            const error = await page.evaluate<string | null>('window.__zohoStudio.error')
            if (error) throw new Error(error)
        },
        calls: () => api<WidgetCallRecord[]>(`/api/sessions/${requireSession().id}/calls`),
        async waitForCall(method: string, { timeout = 5_000 } = {}) {
            const deadline = Date.now() + timeout

            while (Date.now() < deadline) {
                const call = (await widgetPage.calls()).find((item) => item.method === method)
                if (call) return call
                await new Promise((resolve) => setTimeout(resolve, 100))
            }

            throw new Error(`The widget did not call ${method} within ${timeout} ms.`)
        },
        async emit(name: string, data?: unknown) {
            await api(`/api/sessions/${requireSession().id}/events`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, data }),
            })
        },
        async screenshot(name: string) {
            requireSession()
            const path = join(resultsDir, `${name}.png`)
            await page.screenshot({ path, fullPage: true })
            return path
        },
        async finish() {
            if (!session) return

            await mkdir(resultsDir, { recursive: true })
            await writeFile(join(resultsDir, 'calls.json'), `${JSON.stringify(await widgetPage.calls(), null, 4)}\n`)
            await page.screenshot({ path: join(resultsDir, 'final.png'), fullPage: true }).catch(() => {})
            await fetch(`${emulatorUrl}/api/sessions/${session.id}`, { method: 'DELETE' }).catch(() => {})
            session = null
        },
    }

    return widgetPage
}

function toRunName(testInfo: WidgetFixtureTestInfo): string {
    return (
        testInfo.titlePath
            .slice(1)
            .join(' ')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '') || 'run'
    )
}
