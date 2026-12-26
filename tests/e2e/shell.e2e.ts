import { expect, keepScreenshot, openScreen, test, themes } from './support/app'

const sidebar = (page: import('@playwright/test').Page) => page.getByTestId('sidebar')
const crumbs = (page: import('@playwright/test').Page) => page.getByRole('navigation', { name: 'Breadcrumbs' })

test.describe('sidebar', () => {
    test('separates CRM artifacts from Studio features', async ({ page }) => {
        await openScreen(page, '/')
        await expect(sidebar(page).getByText('Zoho CRM', { exact: true })).toBeVisible()
        await expect(sidebar(page).getByText('Studio', { exact: true })).toBeVisible()
        for (const subgroup of ['Data model', 'Automation', 'UI', 'Access']) {
            await expect(sidebar(page).getByText(subgroup, { exact: true })).toBeVisible()
        }
        await expect(sidebar(page).getByRole('link', { name: /Profiles/ })).toContainText('not pulled')
        await expect(
            sidebar(page)
                .getByRole('link', { name: /^Widgets/ })
                .first()
        ).toContainText('2')
        await expect(sidebar(page).getByRole('link', { name: /Widgets Lab/ })).toBeVisible()
    })

    test('opens a parent item with its sub-items and marks the open one', async ({ page }) => {
        await openScreen(page, '/')
        await sidebar(page)
            .getByRole('link', { name: /^Workflows/ })
            .click()
        await expect(page).toHaveURL(/#\/crm\/workflows$/)
        await expect(sidebar(page).getByRole('link', { name: /^Rules/ })).toHaveAttribute('aria-current', 'page')
        await sidebar(page)
            .getByRole('link', { name: /^Actions/ })
            .click()
        await expect(page).toHaveURL(/#\/crm\/workflow-actions$/)
        await expect(page.getByText('Mark contacted').first()).toBeVisible()
    })

    test('expands an item with the chevron without navigating', async ({ page }) => {
        await openScreen(page, '/')
        await sidebar(page).getByRole('button', { name: 'Expand Client scripts' }).click()
        await expect(sidebar(page).getByRole('link', { name: /Static resources/ })).toBeVisible()
        await expect(page).toHaveURL(/#\/$/)
    })

    test('collapsed, shows icons and sub-items on hover, and remembers it', async ({ page }) => {
        await openScreen(page, '/crm/functions')
        await sidebar(page).getByRole('button', { name: 'Collapse the menu' }).click()
        await expect(sidebar(page)).toHaveAttribute('data-collapsed', 'true')
        await sidebar(page).getByRole('link', { name: 'Workflows', exact: true }).hover()
        await expect(sidebar(page).getByRole('link', { name: /Actions/ })).toBeVisible()
        await keepScreenshot(page, 'sidebar-collapsed')
        await page.reload()
        await expect(sidebar(page)).toHaveAttribute('data-collapsed', 'true')
    })
})

test.describe('breadcrumbs', () => {
    const cases = [
        { route: '/', trail: ['Home'] },
        { route: '/crm/functions', trail: ['Zoho CRM', 'Functions', 'score_lead'] },
        { route: '/crm/workflows', trail: ['Zoho CRM', 'Workflows', 'Rules', 'New lead welcome'] },
        { route: '/crm/static-resources', trail: ['Zoho CRM', 'Client scripts', 'Static resources', 'helpers'] },
        { route: '/widgets-lab', trail: ['Studio', 'Widgets Lab'] },
        { route: '/docs', trail: ['Studio', 'API docs', 'CRM'] },
        { route: '/pulls', trail: ['Studio', 'Pull history'] },
        { route: '/logs', trail: ['Studio', 'Logs'] },
    ]

    for (const { route, trail } of cases) {
        test(`name ${route}`, async ({ page }) => {
            await openScreen(page, route)
            await expect(crumbs(page).locator(':scope > :not([aria-hidden])')).toHaveText(trail)
        })
    }

    test('name the open artifact', async ({ page }) => {
        await openScreen(
            page,
            `/crm/workflow-actions?path=${encodeURIComponent('zoho-crm/workflow-actions/field-updates/Mark contacted.json')}`
        )
        await expect(crumbs(page).locator('b[aria-current="page"]')).toHaveText('Mark contacted')
    })
})

test.describe('header', () => {
    test('shows the environment, the scoped pull, and the auth state', async ({ page }) => {
        await openScreen(page, '/crm/workflows')
        await expect(page.getByTestId('environment')).toHaveText('sandbox')
        await page.getByRole('button', { name: /^Pull/ }).click()
        const menu = page.getByRole('menu')
        await expect(menu.getByRole('menuitem')).toHaveText([/Pull all CRM…/, /Workflow rules/, /Workflow actions/])
        await expect(page.getByRole('button', { name: /log in/i })).toBeVisible()
    })

    test('Pull all CRM… opens a checklist of every group and pulls only the checked ones', async ({ page }) => {
        let requested: unknown = null
        await page.route('**/api/pulls', async (route) => {
            if (route.request().method() !== 'POST') {
                return route.fallback()
            }

            requested ??= route.request().postDataJSON()
            await route.fulfill({
                status: 202,
                json: {
                    id: 'run-1',
                    area: 'crm',
                    groups: ['webhooks'],
                    command: 'z-crm:webhooks:pull',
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
        for (const screen of ['/pulls', '/docs', '/widgets-lab']) {
            await openScreen(page, screen)
            await expect(page.getByTestId('topbar').getByRole('button', { name: /^Pull/ })).toBeVisible()
        }

        await page.getByTestId('topbar').getByRole('button', { name: /^Pull/ }).click()
        await page.getByRole('menuitem', { name: /Pull all CRM…/ }).click()
        const dialog = page.getByRole('dialog', { name: 'Pull all CRM' })
        await expect(dialog).toContainText('Automation')
        await expect(dialog).toContainText('replaces fields and layouts')
        await expect(dialog.getByRole('button', { name: /Pull 13 groups/ })).toBeFocused()

        await dialog.getByRole('checkbox', { name: /All groups/ }).uncheck()
        await dialog.getByRole('checkbox', { name: /Webhooks/ }).check()
        await dialog.getByRole('button', { name: /Pull 1 group$/ }).click()
        expect(requested).toEqual({ area: 'crm', groups: ['webhooks'], options: {} })
    })

    test('has no status bar', async ({ page }) => {
        await openScreen(page, '/')
        await expect(page.locator('footer')).toHaveCount(0)
    })
})

test.describe('command palette', () => {
    for (const theme of themes) {
        test(`opens with the keyboard and goes to an artifact (${theme})`, async ({ page }) => {
            await openScreen(page, '/', theme)
            await page.keyboard.press('Control+k')
            const palette = page.getByRole('dialog', { name: 'Search' })
            await expect(palette).toBeVisible()
            await palette.getByRole('combobox').fill('welcome')
            await expect(palette.getByRole('option', { name: /send_welcome/ })).toBeVisible()
            await keepScreenshot(page, `palette-${theme}`)
            await palette.getByRole('option', { name: /send_welcome/ }).click()
            await expect(page).toHaveURL(/#\/crm\/functions\?path=/)
            await expect(palette).toBeHidden()
        })
    }

    test('finds API operations and runs commands', async ({ page }) => {
        await openScreen(page, '/')
        await page.getByRole('button', { name: /Search artifacts/ }).click()
        const palette = page.getByRole('dialog', { name: 'Search' })
        await palette.getByRole('combobox').fill('fields')
        await expect(palette.getByRole('option', { name: /\/settings\/fields/ })).toBeVisible()
        await palette.getByRole('combobox').fill('dark theme')
        await page.keyboard.press('Enter')
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    })
})
