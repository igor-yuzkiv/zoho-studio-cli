import { expect, openScreen, test } from './support/app'

test.describe('git', () => {
    test('the header shows the branch state and uncommitted files as artifacts', async ({ page }) => {
        await openScreen(page, '/')
        const git = page.getByTestId('git')
        await expect(git.getByTestId('git-count')).toHaveText('2')

        await git.getByRole('button', { name: /^Git:/ }).click()
        const popover = page.getByRole('dialog', { name: 'Git' })
        await expect(popover).toContainText('main')
        await expect(popover).toContainText('Functions · 1')
        await expect(popover).toContainText('Other files · 1')
        await expect(popover.getByRole('button', { name: /notes\.md/ })).toBeVisible()

        await popover.getByRole('button', { name: /score_lead/ }).click()
        await expect(popover).toBeHidden()
        await expect(page.getByTestId('detail-header')).toContainText('score_lead')
        await expect(page.getByTestId('uncommitted')).toBeVisible()
    })

    test('lists commits in History and closes on Escape', async ({ page }) => {
        await openScreen(page, '/')
        await expect(page.getByTestId('git')).toBeVisible()
        await page.keyboard.press('g')
        const popover = page.getByRole('dialog', { name: 'Git' })
        await popover.getByRole('tab', { name: 'History' }).click()
        await expect(popover).toContainText('pull: initial import')
        await page.keyboard.press('Escape')
        await expect(popover).toBeHidden()
    })

    test('Home summarizes what is not committed', async ({ page }) => {
        await openScreen(page, '/')
        const block = page.getByTestId('home-git')
        await expect(block).toContainText('Functions · 1')
        await block.getByRole('button', { name: 'Review 2 files' }).click()
        await expect(page.getByRole('dialog', { name: 'Git' })).toBeVisible()
    })

    test('a committed artifact has no uncommitted mark', async ({ page }) => {
        await openScreen(page, '/crm/functions?path=zoho-crm%2Ffunctions%2Fsend_welcome%2Fsend_welcome.metadata.json')
        await expect(page.getByTestId('detail-header')).toContainText('send_welcome')
        await expect(page.getByTestId('uncommitted')).toHaveCount(0)
    })
})
