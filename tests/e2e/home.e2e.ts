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

    test('groups freshness like the sidebar and asks before pulling everything', async ({ page }) => {
        await openScreen(page, '/')
        const table = page.getByTestId('freshness')
        await expect(table).toContainText('Data model')
        await expect(table).toContainText('Modules · Fields · Layouts')
        await expect(table.getByRole('row', { name: /Profiles/ })).toContainText('never')
        await expect(table.getByRole('row', { name: /Widgets/ })).toContainText('2')

        await page.getByRole('button', { name: 'Pull all CRM…' }).click()
        const dialog = page.getByRole('dialog', { name: 'Pull all CRM groups?' })
        await expect(dialog).toContainText('replaced with what Zoho returns')
        await dialog.getByRole('button', { name: 'Cancel' }).click()
        await expect(dialog).toBeHidden()

        await page.getByRole('button', { name: 'Pull all CRM…' }).click()
        await expect(dialog.getByRole('button', { name: 'Pull all' })).toBeFocused()
        await page.keyboard.press('Escape')
        await expect(dialog).toBeHidden()
        await expect(page.getByRole('button', { name: 'Pull all CRM…' })).toBeFocused()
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
        await page.getByRole('tab', { name: /Project log/ }).click()
        await expect(page).toHaveURL(/tab=project-log/)
    })
})
