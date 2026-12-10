import { mkdir, mkdtemp, realpath, rm } from 'node:fs/promises'
import { join } from 'node:path'

import { credentialsHomeEnvName } from '@zoho-studio/core'

import { appendFileSync } from 'node:fs'

import { startBrowserServer } from '@/commands/browser/browser-server.service'
import type { ProgramLauncher } from '@/commands/browser/project-opener.service'
import { resolveWebAsset } from '@/commands/browser/web-assets.service'

import { writeApiDocsFixtures } from '../../support/api-docs'
import { commitFixtureProject, writeFixtureProject } from './fixture-project'

/**
 * Started by Playwright's webServer: a throwaway home (no profiles, no tokens, built fixture API
 * specs) and the fixture project, served from the current code and the last `build:web`. Without
 * tokens a pull fails before any request leaves, so nothing here reaches Zoho.
 */
const port = Number(process.env.E2E_PORT ?? 4799)

// Kept in the git-ignored temp/e2e/ and wiped on the next start: Playwright may stop the server
// without a signal it can handle, so cleaning up on exit is not reliable.
const serverRoot = join(import.meta.dir, '../../../temp/e2e/server')
await rm(serverRoot, { recursive: true, force: true })
await mkdir(serverRoot, { recursive: true })

const home = await realpath(await mkdtemp(join(serverRoot, 'home-')))
process.env[credentialsHomeEnvName] = home
await writeApiDocsFixtures(join(home, 'references'), { build: true })

const projectPath = await realpath(await mkdtemp(join(serverRoot, 'project-')))
await writeFixtureProject(projectPath)
await commitFixtureProject(projectPath)
process.chdir(projectPath)

/** VS Code and the file manager are never started: every launch is written to a file the tests read. */
const launchLogPath = join(serverRoot, 'launches.log')
const recordingLauncher: ProgramLauncher = {
    platform: 'linux',
    has: () => true,
    launch: (command) => appendFileSync(launchLogPath, `${JSON.stringify(command)}\n`),
}

const server = startBrowserServer({ projectPath, port, resolveAsset: resolveWebAsset, launcher: recordingLauncher })
console.log(`e2e server at http://127.0.0.1:${server.port}/ for ${projectPath}`)
