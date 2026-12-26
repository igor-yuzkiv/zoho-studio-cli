import { expect, openScreen, test } from './support/app'

const rail = (page: import('@playwright/test').Page) => page.getByTestId('details-rail')

test.describe('workflows', () => {
    test('a rule links to its actions and an action back to its rules', async ({ page }) => {
        await openScreen(page, '/crm/workflows?path=zoho-crm%2Fworkflows%2FNew%20lead%20welcome.json')
        const actions = rail(page).locator('[data-relation="Actions"]')
        await expect(actions.getByRole('link')).toHaveText(['Mark contacted', 'Welcome email', 'Run welcome'])
        await actions.getByRole('link', { name: 'Mark contacted' }).click()
        await expect(page).toHaveURL(/#\/crm\/workflow-actions\?path=/)
        await rail(page).locator('[data-relation="Used in rules"]').getByRole('link', { name: 'New lead welcome' }).click()
        await expect(page.getByTestId('detail-header')).toContainText('New lead welcome')
    })

    test('the pull of Workflows covers rules and actions', async ({ page }) => {
        await openScreen(page, '/crm/workflow-actions')
        await page.getByRole('button', { name: /^Pull/ }).click()
        await expect(page.getByRole('menuitem')).toHaveText([/Pull all CRM…/, /Workflow rules/, /Workflow actions/])
    })
})

test.describe('functions', () => {
    test('show what uses them, from pulled data only', async ({ page }) => {
        await openScreen(page, '/crm/functions?path=zoho-crm%2Ffunctions%2Fsend_welcome%2Fsend_welcome.metadata.json')
        await expect(rail(page).locator('[data-relation="Used by actions"]').getByRole('link')).toHaveText(['Run welcome'])
        await expect(rail(page).locator('[data-relation="Used by rules"]').getByRole('link')).toHaveText(['New lead welcome'])
        await rail(page).getByRole('link', { name: 'Run welcome' }).click()
        await expect(rail(page).locator('[data-relation="Runs function"]').getByRole('link')).toHaveText(['send_welcome'])
    })
})

test.describe('client scripts', () => {
    test('scripts and static resources are one section', async ({ page }) => {
        await openScreen(page, '/crm/client-scripts')
        const sidebar = page.getByTestId('sidebar')
        await expect(sidebar.getByRole('link', { name: /^Scripts/ })).toHaveAttribute('aria-current', 'page')
        await sidebar.getByRole('link', { name: /^Static resources/ }).click()
        await expect(page.getByTestId('detail-header')).toContainText('helpers')
        await expect(page.getByRole('code').or(page.locator('pre')).first()).toContainText('isBlank')
    })
})

test.describe('CRM widgets', () => {
    test('list by type, filter by source and show the widget in Details', async ({ page }) => {
        await openScreen(page, '/crm/widgets')
        const list = page.getByTestId('list-pane')
        await expect(list).toContainText('Related list')
        await expect(list).toContainText('Telephony')
        await expect(list.getByRole('button', { name: /WorkDriveRelatedList/ })).toContainText('zoho · v4')
        await list.getByRole('button', { name: 'Extensions' }).click()
        await expect(list.getByRole('button', { name: /WorkDriveRelatedList/ })).toHaveCount(0)
        await expect(list.getByRole('button', { name: /Dialer/ })).toContainText('extension')
        await list.getByRole('button', { name: 'All' }).click()
        await list.getByRole('button', { name: /WorkDriveRelatedList/ }).click()
        const details = page.getByTestId('details-rail')
        await expect(details).toContainText('Organization')
        await expect(details).toContainText('Zoho · version 4')
        await expect(details).toContainText('not compatible')
        await expect(details).toContainText('zoho-crm/widgets/WorkDriveRelatedList.json')
        await expect(page.getByRole('tab', { name: 'JSON' })).toBeVisible()
    })
})

test.describe('CRM widget build', () => {
    test('downloads the build of a widget hosted by Zoho and offers none for an external one', async ({ page }) => {
        await page.route('**/api/widgets/crm/build?*', (route) =>
            route.fulfill({ status: 200, contentType: 'application/zip', body: Buffer.from([0x50, 0x4b, 0x03, 0x04]) })
        )
        await openScreen(page, '/crm/widgets?path=zoho-crm%2Fwidgets%2FWorkDriveRelatedList.json')
        const downloadEvent = page.waitForEvent('download')
        await page.getByRole('button', { name: 'Download build' }).click()
        expect((await downloadEvent).suggestedFilename()).toBe('WorkDriveRelatedList.zip')

        await page.getByTestId('list-pane').getByRole('button', { name: /Dialer/ }).click()
        await expect(page.getByRole('button', { name: 'Download build' })).toHaveCount(0)
    })

    test('shows Zoho’s refusal instead of a file', async ({ page, consoleErrors }) => {
        await page.route('**/api/widgets/crm/build?*', (route) =>
            route.fulfill({ status: 502, json: { error: 'the widget has no package (INVALID_DATA)' } })
        )
        await openScreen(page, '/crm/widgets?path=zoho-crm%2Fwidgets%2FWorkDriveRelatedList.json')
        await page.getByRole('button', { name: 'Download build' }).click()
        await expect(page.getByRole('status')).toContainText('the widget has no package')
        // The browser logs the refused request itself.
        consoleErrors.length = 0
    })
})

test.describe('Widgets Lab', () => {
    test('use the list and detail template with a clear not-open state', async ({ page }) => {
        await openScreen(page, '/widgets-lab')
        await expect(page.getByTestId('list-pane').getByRole('button', { name: /lead-card/ })).toBeVisible()
        await expect(page.getByTestId('widget-stage')).toContainText('The widget is not open')
        await expect(page.getByRole('button', { name: 'Clear' })).toBeDisabled()
        await page.getByRole('tab', { name: /Manifest/ }).click()
        await expect(page.locator('pre').first()).toContainText('Custom Related List')
        await expect(page).toHaveURL(/tab=manifest/)
    })
})

test.describe('API docs', () => {
    test('group operations by resource and open one from the palette', async ({ page }) => {
        await openScreen(page, '/docs/crm')
        await expect(page.getByTestId('list-pane').getByRole('button', { name: /settings/i }).first()).toBeVisible()

        await page.keyboard.press('Control+k')
        await page.getByRole('dialog', { name: 'Search' }).getByRole('combobox').fill('fields')
        await page.getByRole('option', { name: /\/settings\/fields/ }).click()
        await expect(page.getByTestId('detail-header')).toContainText('/settings/fields')
        await expect(page.getByTestId('api-name')).toHaveText('createFields')
    })

    test('say plainly when a search finds nothing', async ({ page }) => {
        await openScreen(page, '/docs/crm')
        await page.getByTestId('list-pane').getByRole('textbox').fill('nothingmatcheshere')
        await expect(page.getByTestId('list-pane').locator('[data-state="empty"]')).toContainText('No operation holds every word')
    })
})

test.describe('module pull tab', () => {
    test('pulls the checked groups for the module, fields and layouts by default', async ({ page }) => {
        const requested: unknown[] = []
        await page.route('**/api/pulls', async (route) => {
            if (route.request().method() !== 'POST') {
                return route.fallback()
            }

            requested.push(route.request().postDataJSON())
            await route.fulfill({
                status: 202,
                json: {
                    id: 'run-1',
                    area: 'crm',
                    groups: ['fields'],
                    command: 'z-crm:fields:pull --module=Leads',
                    status: 'running',
                    pendingGroups: [],
                    total: 0,
                    completed: 0,
                    currentItem: null,
                    log: [],
                    startedAt: new Date().toISOString(),
                    finishedAt: null,
                    authRequired: false,
                },
            })
        })
        await openScreen(page, '/crm/modules?module=Leads')
        await expect(page.getByRole('button', { name: 'Pull this module' })).toHaveCount(0)
        await page.getByRole('tab', { name: 'Pull' }).click()

        const tab = page.getByTestId('module-pull')
        await expect(tab.getByRole('checkbox')).toHaveCount(5)
        await expect(page.getByTestId('module-pull-commands')).toHaveText(
            'z-crm:fields:pull --module=Leads · z-crm:layouts:pull --module=Leads'
        )
        await tab.getByRole('checkbox', { name: /Blueprints/ }).check()
        await expect(page.getByTestId('module-pull-commands')).toContainText('z-crm:blueprints:pull --module=Leads')

        await tab.getByRole('button', { name: 'Pull selected for Leads' }).click()
        await expect.poll(() => requested[0]).toEqual({
            area: 'crm',
            groups: ['fields', 'layouts', 'blueprints'],
            options: { module: 'Leads' },
        })
    })
})
