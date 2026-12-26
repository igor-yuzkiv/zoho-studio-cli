import { expect, keepScreenshot, openScreen, test, themes } from './support/app'
import { neverPulledGroup } from './support/fixture-project'

/** Every screen, with text that only the rendered screen shows. */
const screens: { route: string; name: string; shows: string }[] = [
    { route: '/', name: 'home', shows: 'Acme Corp' },
    { route: '/pulls', name: 'pull-history', shows: 'z-crm:static-resources:pull' },
    { route: '/logs', name: 'logs', shows: 'Command failed' },
    { route: '/crm/functions', name: 'functions', shows: 'send_welcome' },
    { route: '/crm/modules', name: 'modules', shows: 'Lead Status' },
    { route: '/crm/workflows', name: 'workflows', shows: 'New lead welcome' },
    { route: '/crm/workflow-actions', name: 'workflow-actions', shows: 'Mark contacted' },
    { route: '/crm/blueprints', name: 'blueprints', shows: 'Lead qualification' },
    { route: '/crm/webhooks', name: 'webhooks', shows: 'Notify billing' },
    { route: '/crm/global-picklists', name: 'global-picklists', shows: 'Industry' },
    { route: `/crm/${neverPulledGroup}`, name: neverPulledGroup, shows: 'never pulled' },
    { route: '/crm/client-scripts', name: 'client-scripts', shows: 'Validate email' },
    { route: '/crm/static-resources', name: 'static-resources', shows: 'helpers' },
    { route: '/crm/widgets', name: 'crm-widgets', shows: 'WorkDriveRelatedList' },
    { route: '/widgets-lab', name: 'widgets-lab', shows: 'lead-card' },
    { route: '/docs', name: 'docs', shows: 'createFields' },
]

for (const theme of themes) {
    test.describe(`${theme} theme`, () => {
        for (const screen of screens) {
            test(`${screen.name} opens`, async ({ page }) => {
                await openScreen(page, screen.route, theme)
                await expect(page.getByText(screen.shows).first()).toBeVisible()
                await keepScreenshot(page, `${screen.name}-${theme}`)
            })
        }

        test('pull dialog opens', async ({ page }) => {
            await openScreen(page, '/crm/functions', theme)
            await page.getByTestId('topbar').getByRole('button', { name: /^Pull/ }).click()
            await page.getByRole('menuitem', { name: /Functions/ }).click()
            await expect(page.getByRole('dialog')).toBeVisible()
            await keepScreenshot(page, `pull-dialog-${theme}`)
        })

        test('login dialog opens', async ({ page }) => {
            await openScreen(page, '/', theme)
            await page
                .getByRole('button', { name: /log in/i })
                .first()
                .click()
            await expect(page.getByRole('dialog')).toBeVisible()
            await keepScreenshot(page, `login-dialog-${theme}`)
        })
    })
}
