import { test as base, expect, type Page } from '@playwright/test'

export type Theme = 'light' | 'dark'

export const themes: Theme[] = ['light', 'dark']

/**
 * Every test fails on a console error or an uncaught exception, so a screen that breaks while
 * rendering fails its smoke test even when it still shows something.
 */
export const test = base.extend<{ consoleErrors: string[] }>({
    consoleErrors: [
        async ({ page }, use) => {
            const errors: string[] = []
            page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
            page.on('pageerror', (error) => errors.push(error.message))
            await use(errors)
            expect(errors, 'console errors').toEqual([])
        },
        { auto: true },
    ],
})

export { expect }

/** Opens a hash route with the theme already stored, as a returning user would. */
export async function openScreen(page: Page, route: string, theme: Theme = 'light'): Promise<void> {
    await page.addInitScript((value) => localStorage.setItem('zoho-studio:theme', value), theme)
    await page.goto(`/#${route}`)
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
}

/** A full-page screenshot kept with the run's results, never in the repository. */
export async function keepScreenshot(page: Page, name: string): Promise<void> {
    await page.screenshot({ path: test.info().outputPath(`${name}.png`), fullPage: true })
}
