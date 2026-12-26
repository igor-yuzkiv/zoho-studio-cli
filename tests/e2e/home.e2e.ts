import { expect, openScreen, test } from './support/app'

test.describe('home', () => {
    test('shows what the last pull changed and links to the rest', async ({ page }) => {
        await openScreen(page, '/')
        const changes = page.locator('section[aria-labelledby="home-changes"]')
        await expect(changes).toContainText('z-crm:static-resources:pull')
        await expect(changes).toContainText('The last pull changed nothing.')
    })

    test('lists failed, never pulled and stale groups under Needs attention', async ({ page }) => {
        await openScreen(page, '/')
        const attention = page.getByTestId('needs-attention')
        await expect(attention).toContainText('z-crm:static-resources:pull finished with errors')
        await expect(attention).toContainText('Profiles never pulled')
        await expect(attention).toContainText('Webhooks pulled')
        await expect(attention).toContainText('older than 14 days')

        await attention.getByRole('link', { name: 'Open log' }).click()
        await expect(page).toHaveURL(/#\/pulls\?path=2026-12-02/)
        await expect(page.getByTestId('detail-header')).toContainText('z-crm:static-resources:pull')
    })

    test('groups freshness like the sidebar and has no pull actions', async ({ page }) => {
        await openScreen(page, '/')
        const table = page.getByTestId('freshness')
        await expect(table).toContainText('Data model')
        await expect(table).toContainText('Modules · Fields · Layouts')
        await expect(table.getByRole('row', { name: /Profiles/ })).toContainText('never')
        await expect(table.getByRole('row', { name: /Widgets/ })).toContainText('2')
        await expect(table.getByRole('button')).toHaveCount(0)
        await expect(page.locator('main').getByRole('button', { name: 'Pull all CRM…' })).toHaveCount(0)
    })

    test('remembers opened artifacts', async ({ page }) => {
        await openScreen(page, '/')
        await expect(page.getByText('Artifacts you open show here')).toBeVisible()
        await openScreen(page, '/crm/functions?path=zoho-crm%2Ffunctions%2Fscore_lead%2Fscore_lead.metadata.json')
        await expect(page.getByTestId('detail-header')).toContainText('score_lead')
        await page.getByRole('link', { name: 'Home' }).first().click()
        const recent = page.locator('section[aria-labelledby="home-recent"]')
        await recent.getByRole('link', { name: /score_lead/ }).click()
        await expect(page.getByTestId('detail-header')).toContainText('score_lead')
    })
})

test.describe('pull history', () => {
    test('lists recorded pulls and shows what each changed', async ({ page }) => {
        await openScreen(page, '/pulls')
        const list = page.getByTestId('list-pane')
        await expect(list.getByRole('button')).toHaveCount(2)
        await list.getByRole('button', { name: /functions:pull/ }).click()
        await expect(page.getByRole('tab', { name: /Changes/ })).toContainText('7')
        await expect(page.getByText('old_helper', { exact: true })).toBeVisible()
        await expect(page.getByRole('tab', { name: /Project log/ })).toHaveCount(0)
    })

    test('shows the status and errors of a group and leads to the log of the run', async ({ page }) => {
        await openScreen(page, '/pulls')
        await page.getByTestId('list-pane').getByRole('button', { name: /static-resources:pull/ }).click()
        const group = page.getByTestId('pulled-group')
        await expect(group).toContainText('partial')
        await expect(group).toContainText('Invalid URL')

        await page.getByRole('link', { name: 'Show in Logs' }).click()
        await expect(page.getByTestId('log-entries').getByRole('button')).toHaveCount(2)
        await page.getByRole('button', { name: 'Show every run' }).click()
        await expect(page.getByTestId('log-entries').getByRole('button')).toHaveCount(3)
    })
})

test.describe('logs', () => {
    test('filter by level and by command', async ({ page }) => {
        await openScreen(page, '/logs')
        const entries = page.getByTestId('log-entries').getByRole('button')
        await expect(entries).toHaveCount(3)

        await page.getByLabel('Level').selectOption('warn')
        await expect(entries).toHaveCount(2)
        await page.getByLabel('Command', { exact: true }).selectOption('z-crm:functions:deploy')
        await expect(entries).toHaveCount(1)
        await expect(page).toHaveURL(/level=warn/)

        await entries.first().click()
        await expect(page.getByTestId('logs')).toContainText('compile error')
    })
})
