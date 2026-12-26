import { expect, openScreen, test } from './support/app'

const listPane = (page: import('@playwright/test').Page) => page.getByTestId('list-pane')

test.describe('list states', () => {
    test('an error reads as an error, not as an empty list', async ({ page, consoleErrors }) => {
        await page.route('**/api/json?path=zoho-crm%2Ffunctions', (route) =>
            route.fulfill({
                status: 500,
                contentType: 'application/json',
                body: JSON.stringify({ error: 'disk on fire' }),
            })
        )
        await openScreen(page, '/crm/functions')
        await expect(listPane(page).locator('[data-state="error"]')).toContainText('disk on fire')
        consoleErrors.length = 0
    })

    test('an empty group says so', async ({ page }) => {
        await page.route('**/api/json?path=zoho-crm%2Fwebhooks', (route) => route.fulfill({ json: {} }))
        await openScreen(page, '/crm/webhooks')
        await expect(listPane(page).locator('[data-state="empty"]')).toContainText('No webhooks')
    })

    test('a filter without results offers to clear it', async ({ page }) => {
        await openScreen(page, '/crm/functions')
        await listPane(page).getByRole('textbox').fill('zzz')
        await expect(listPane(page).locator('[data-state="no-match"]')).toContainText('Nothing matches “zzz”')
        await expect(page.getByTestId('list-footer')).toContainText('0 of 2 functions')
        await listPane(page).getByRole('button', { name: 'Clear the filter' }).first().click()
        await expect(page.getByText('send_welcome')).toBeVisible()
    })

    test('a group that was never pulled offers a pull', async ({ page }) => {
        await openScreen(page, '/crm/profiles')
        await expect(page.getByRole('button', { name: /Pull profiles/ })).toBeVisible()
    })
})

test.describe('selection in the address', () => {
    test('reload and Back return to the same artifact and tab', async ({ page }) => {
        await openScreen(page, '/crm/functions')
        await page.getByRole('button', { name: 'send_welcome' }).click()
        await page.getByRole('tab', { name: /Arguments/ }).click()
        await expect(page).toHaveURL(/path=.*send_welcome.*tab=arguments|tab=arguments.*path=.*send_welcome/)
        await page.reload()
        await expect(page.getByRole('tab', { name: /Arguments/ })).toHaveAttribute('aria-selected', 'true')
        await expect(page.getByRole('cell', { name: 'leadId' })).toBeVisible()

        await page.getByRole('button', { name: 'score_lead' }).click()
        await expect(page.getByRole('tab', { name: /Arguments/ })).toHaveAttribute('aria-selected', 'true')
        await page.getByTestId('sidebar').getByRole('link', { name: /^Webhooks/ }).click()
        await page.goBack()
        await expect(page.getByTestId('detail-header')).toContainText('score_lead')
        await expect(page.getByRole('tab', { name: /Arguments/ })).toHaveAttribute('aria-selected', 'true')
    })
})

test.describe('quick actions', () => {
    test.use({ permissions: ['clipboard-read', 'clipboard-write'] })

    test('copy the API name and the path', async ({ page }) => {
        await openScreen(page, '/crm/functions?path=zoho-crm%2Ffunctions%2Fsend_welcome%2Fsend_welcome.metadata.json')
        await page.getByTestId('detail-header').getByRole('button', { name: 'Copy API name' }).click()
        expect(await page.evaluate('navigator.clipboard.readText()')).toBe('send_welcome')
        await page.getByRole('button', { name: 'More actions' }).click()
        await page.getByRole('menuitem', { name: 'Copy relative path' }).click()
        expect(await page.evaluate('navigator.clipboard.readText()')).toBe(
            'zoho-crm/functions/send_welcome/send_welcome.deluge'
        )
        await expect(page.getByRole('status')).toContainText('Copied relative path')
    })

    test('Pull this artifact pulls the open artifact with --id', async ({ page }) => {
        let requested: unknown = null
        await page.route('**/api/pulls', async (route) => {
            if (route.request().method() !== 'POST') {
                return route.fallback()
            }

            requested = route.request().postDataJSON()
            await route.fulfill({
                status: 202,
                json: {
                    id: 'run-1',
                    area: 'crm',
                    groups: ['functions'],
                    command: 'z-crm:functions:pull --id=1000000000000001001',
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
        await openScreen(page, '/crm/functions?path=zoho-crm%2Ffunctions%2Fsend_welcome%2Fsend_welcome.metadata.json')
        await page.getByRole('button', { name: 'More actions' }).click()
        await expect(page.getByRole('menuitem', { name: /^Pull .* of / })).toHaveCount(0)
        await page.getByRole('menuitem', { name: 'Pull this artifact' }).click()

        await expect(page.getByRole('status')).toContainText('--id=1000000000000001001')
        expect(requested).toEqual({ area: 'crm', groups: ['functions'], options: { id: '1000000000000001001' } })
    })

    test('no action appears twice on a screen', async ({ page }) => {
        await openScreen(page, '/crm/functions')
        await expect(page.getByRole('button', { name: /^Copy path/ })).toHaveCount(1)
    })

    test('copy a field name from the module table', async ({ page }) => {
        await openScreen(page, '/crm/modules?module=Leads')
        await expect(page.getByRole('button', { name: 'Copy API name' }).first()).toBeAttached()
    })
})

test.describe('keyboard', () => {
    test('slash focuses the filter and arrows move the selection', async ({ page }) => {
        await openScreen(page, '/crm/functions')
        await page.keyboard.press('/')
        await expect(listPane(page).getByRole('textbox')).toBeFocused()
        await page.keyboard.press('ArrowDown')
        await page.keyboard.press('Home')
        await expect(page.getByTestId('detail-header')).toContainText('Send welcome')
        await page.keyboard.press('End')
        await expect(page.getByTestId('detail-header')).toContainText('score_lead')
    })
})
