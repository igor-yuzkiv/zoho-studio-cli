import { defineConfig, devices } from '@playwright/test'

const port = Number(process.env.E2E_PORT ?? 4799)

/** E2E tests of the browser app; `bun run test:e2e` builds the page first. Specs end in `.e2e.ts` so `bun test` skips them. */
export default defineConfig({
    testDir: 'tests/e2e',
    testMatch: '**/*.e2e.ts',
    outputDir: 'temp/e2e/results',
    fullyParallel: true,
    reporter: [['list'], ['html', { outputFolder: 'temp/e2e/report', open: 'never' }]],
    use: {
        baseURL: `http://127.0.0.1:${port}/`,
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
    },
    projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } }],
    webServer: {
        command: 'bun tests/e2e/support/start-server.ts',
        url: `http://127.0.0.1:${port}/api/project`,
        env: { E2E_PORT: String(port) },
        reuseExistingServer: false,
        stdout: 'pipe',
    },
})
