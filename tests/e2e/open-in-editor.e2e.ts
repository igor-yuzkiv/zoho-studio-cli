import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { expect, openScreen, test } from './support/app'

// The e2e server records launches instead of starting VS Code; see support/start-server.ts.
const launchLog = join(import.meta.dirname, '../../temp/e2e/server/launches.log')

async function launches(): Promise<string[][]> {
    const text = await readFile(launchLog, 'utf8').catch(() => '')
    return text
        .split('\n')
        .filter(Boolean)
        .map((line) => JSON.parse(line) as string[])
}

async function expectLaunch(matcher: (command: string[]) => boolean) {
    await expect.poll(async () => (await launches()).some(matcher)).toBe(true)
}

test('the primary button opens the artifact file in VS Code', async ({ page }) => {
    await openScreen(page, '/crm/functions?path=zoho-crm%2Ffunctions%2Fsend_welcome%2Fsend_welcome.metadata.json')
    await page.getByRole('button', { name: 'Open in VS Code' }).click()
    await expectLaunch((command) => command[0] === 'code' && command.at(-1)!.endsWith('send_welcome/send_welcome.deluge'))
    await expect(page.getByRole('status')).toContainText('Opening')
})

test('E opens the open artifact, and the header opens the project', async ({ page }) => {
    await openScreen(page, '/crm/workflows')
    await page.keyboard.press('e')
    await expectLaunch((command) => command[0] === 'code' && command.at(-1)!.endsWith('workflows/New lead welcome.json'))
    await page.getByRole('button', { name: 'Open project in VS Code' }).click()
    await expectLaunch((command) => command[0] === 'code' && /zoho-studio-e2e|project-/.test(command.at(-1)!) && !command.at(-1)!.includes('/data/'))
})

test('Reveal folder shows the artifact in the file manager', async ({ page }) => {
    await openScreen(page, '/crm/static-resources')
    await page.getByRole('button', { name: 'More actions' }).click()
    await page.getByRole('menuitem', { name: 'Reveal folder' }).click()
    await expectLaunch((command) => command[0] === 'xdg-open' && command.at(-1)!.includes('static-resources/crm/helpers'))
})
