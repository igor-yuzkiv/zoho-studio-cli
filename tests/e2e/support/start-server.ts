import { mkdir, mkdtemp, realpath, rm } from 'node:fs/promises'
import { join } from 'node:path'

import { credentialsHomeEnvName } from '@zoho-studio/core'

import { startBrowserServer } from '@/commands/browser/browser-server.service'
import { resolveWebAsset } from '@/commands/browser/web-assets.service'

import { writeApiDocsFixtures } from '../../support/api-docs'
import { writeFixtureProject } from './fixture-project'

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
process.chdir(projectPath)

const server = startBrowserServer({ projectPath, port, resolveAsset: resolveWebAsset })
console.log(`e2e server at http://127.0.0.1:${server.port}/ for ${projectPath}`)
