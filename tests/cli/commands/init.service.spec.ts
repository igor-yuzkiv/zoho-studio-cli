import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { mkdtemp, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { resolveStudioVersionPath, resolveWorkspaceSettingsDirPath, resolveWorkspaceSettingsPath } from '@zoho-studio/core'
import { version as studioVersion } from '../../../package.json'
import { initializeProject } from '@/commands/init/init.service'
import { clearProjectCache, defaultProjectSettings } from '@zoho-studio/core'

let workingPath: string

beforeEach(async () => {
    clearProjectCache()
    workingPath = await mkdtemp(join(tmpdir(), 'zoho-studio-init-'))
})

afterEach(async () => {
    await rm(workingPath, { recursive: true, force: true })
})

function readTemplateFile(projectPath: string, relativePath: string): Promise<string> {
    return Bun.file(join(projectPath, relativePath)).text()
}

describe('initializeProject', () => {
    test('makes the new project a git repository without a commit', async () => {
        const result = await initializeProject(workingPath)

        expect(result.git).toBe('initialized')
        expect((await stat(join(workingPath, '.git'))).isDirectory()).toBe(true)
        expect(Bun.spawnSync(['git', 'rev-parse', '--verify', 'HEAD'], { cwd: workingPath }).exitCode).not.toBe(0)
    })

    test('does not nest a repository inside an existing one', async () => {
        Bun.spawnSync(['git', 'init', '--quiet'], { cwd: workingPath })
        const projectPath = join(workingPath, 'crm')

        const result = await initializeProject(projectPath)

        expect(result.git).toBe('existing')
        expect(await Bun.file(join(projectPath, '.git')).exists()).toBe(false)
    })

    test('still creates the project when git is not installed', async () => {
        const result = await initializeProject(workingPath, { gitExecutable: join(workingPath, 'no-git') })

        expect(result.git).toBe('unavailable')
        expect(await Bun.file(resolveWorkspaceSettingsPath(workingPath)).exists()).toBe(true)
    })

    test('scaffolds the project tree and writes the settings', async () => {
        const result = await initializeProject(workingPath)

        expect(await Bun.file(resolveWorkspaceSettingsPath(workingPath)).json()).toEqual(defaultProjectSettings)
        expect(await Bun.file(join(workingPath, 'data/.gitkeep')).exists()).toBe(true)
        expect(await Bun.file(join(workingPath, 'src/zoho-crm/functions/.gitkeep')).exists()).toBe(true)
        expect(await readTemplateFile(workingPath, 'logs/.gitignore')).toBe('*.log\npulls/\nzoho-crm/widgets/\n')
        expect(await readTemplateFile(workingPath, '.zoho-studio/.gitignore')).toBe(
            'settings.json\norg.json\nmigrations.json\n'
        )
        expect(await readTemplateFile(workingPath, '.gitignore')).toBe(
            'node_modules\ntest-results/\ndata/.removed/\n'
        )
        expect(await Bun.file(join(workingPath, 'src/zoho-crm/widgets/.gitkeep')).exists()).toBe(true)
        expect(await Bun.file(join(workingPath, 'widgets/.gitkeep')).exists()).toBe(false)
        expect(await Bun.file(join(workingPath, '.claude/settings.json')).json()).toMatchObject({
            permissions: {
                ask: expect.arrayContaining(['Bash(bun run scripts/*)']),
                deny: expect.arrayContaining(['Read(**/.env)', 'Read(~/.zoho-studio/projects/**)']),
            },
        })
        expect(await Bun.file(join(workingPath, 'package.json')).json()).toMatchObject({
            dependencies: { '@zoho-studio/core': 'link:@zoho-studio/core' },
        })
        expect(await Bun.file(join(workingPath, 'tsconfig.json')).json()).toMatchObject({ exclude: ['src/zoho-crm/widgets/*/src'] })
        expect(await readTemplateFile(workingPath, 'CLAUDE.md')).toContain('/zoho-studio:basics')
        expect(await readTemplateFile(workingPath, 'CLAUDE.md')).not.toContain('Before you design')
        expect(await readTemplateFile(workingPath, 'findings/README.md')).toContain('/zoho-studio:findings')
        expect(await Bun.file(join(workingPath, '.claude/skills/findings/SKILL.md')).exists()).toBe(false)
        expect(await Bun.file(join(workingPath, 'scripts/example.ts')).exists()).toBe(true)
        expect(await Bun.file(join(workingPath, 'scripts/migrate.ts')).exists()).toBe(true)
        expect(await Bun.file(join(workingPath, 'migrations/zoho-crm/.gitkeep')).exists()).toBe(true)
        expect(await Bun.file(join(workingPath, 'package.json')).json()).toMatchObject({
            scripts: { migrate: 'bun run scripts/migrate.ts' },
        })
        expect(result.templateFiles.every(({ outcome }) => outcome === 'created')).toBe(true)
    })

    test('keeps the settings readable by the owner only', async () => {
        await initializeProject(workingPath)

        const mode = (await stat(resolveWorkspaceSettingsPath(workingPath))).mode & 0o777

        expect(mode).toBe(0o600)
    })

    test('creates a missing target folder', async () => {
        const projectPath = join(workingPath, 'my-app')

        await initializeProject(projectPath)

        expect(await Bun.file(resolveWorkspaceSettingsPath(projectPath)).exists()).toBe(true)
    })

    test('never overwrites an existing root .gitignore', async () => {
        await Bun.write(join(workingPath, '.gitignore'), 'dist\n')

        const result = await initializeProject(workingPath)

        expect(await readTemplateFile(workingPath, '.gitignore')).toBe('dist\n')
        expect(result.templateFiles).toContainEqual({ path: '.gitignore', outcome: 'skipped' })
    })

    test('never overwrites a template file the user has edited', async () => {
        await initializeProject(workingPath)
        await Bun.write(join(workingPath, 'logs/.gitignore'), 'edited\n')

        const result = await initializeProject(workingPath, { force: true })

        expect(await readTemplateFile(workingPath, 'logs/.gitignore')).toBe('edited\n')
        expect(result.templateFiles).toContainEqual({ path: 'logs/.gitignore', outcome: 'skipped' })
    })

    test('restores a template file the user deleted', async () => {
        await initializeProject(workingPath)
        await rm(join(workingPath, 'logs/.gitignore'))

        const result = await initializeProject(workingPath, { force: true })

        expect(await readTemplateFile(workingPath, 'logs/.gitignore')).toBe('*.log\npulls/\nzoho-crm/widgets/\n')
        expect(result.templateFiles).toContainEqual({ path: 'logs/.gitignore', outcome: 'created' })
    })

    test('never deletes pulled artifacts, even when forced', async () => {
        await initializeProject(workingPath)
        const artifactPath = join(workingPath, 'data/zoho-crm/functions/send_invoice/Send Invoice.deluge')
        await Bun.write(artifactPath, 'info "sent";')

        await initializeProject(workingPath, { force: true })

        expect(await Bun.file(artifactPath).text()).toBe('info "sent";')
    })

    test('records the studio version the project starts from', async () => {
        const result = await initializeProject(workingPath)

        expect(await Bun.file(resolveStudioVersionPath(workingPath)).text()).toBe(`${studioVersion}\n`)
        expect(result.templateFiles).toContainEqual({ path: '.zoho-studio/version', outcome: 'created' })
    })

    test('keeps the recorded studio version when forced', async () => {
        await initializeProject(workingPath)
        await Bun.write(resolveStudioVersionPath(workingPath), '1.0.0\n')

        const result = await initializeProject(workingPath, { force: true })

        expect(await Bun.file(resolveStudioVersionPath(workingPath)).text()).toBe('1.0.0\n')
        expect(result.templateFiles).toContainEqual({ path: '.zoho-studio/version', outcome: 'skipped' })
    })

    test('leaves the studio version to git', async () => {
        await initializeProject(workingPath)

        const ignored = Bun.spawnSync(['git', 'check-ignore', '-q', '.zoho-studio/version'], { cwd: workingPath })

        expect(ignored.exitCode).toBe(1)
    })

    test('fails on an already initialized folder', async () => {
        await initializeProject(workingPath)

        await expect(initializeProject(workingPath)).rejects.toThrow(/already exists.*--force/s)
    })

    test('fails when .zoho-studio exists as a file', async () => {
        await Bun.write(resolveWorkspaceSettingsDirPath(workingPath), 'content')

        await expect(initializeProject(workingPath)).rejects.toThrow(/not a directory/)
    })

    test('resets settings.json to the defaults when forced', async () => {
        await Bun.write(
            resolveWorkspaceSettingsPath(workingPath),
            JSON.stringify({ api: { version: 'stale' }, auth: { clientId: '1000.CLIENT' } })
        )

        await initializeProject(workingPath, { force: true })

        expect(await Bun.file(resolveWorkspaceSettingsPath(workingPath)).json()).toEqual(defaultProjectSettings)
    })

    test('fails when the target path is a file', async () => {
        const filePath = join(workingPath, 'not-a-folder')
        await Bun.write(filePath, 'content')

        await expect(initializeProject(filePath)).rejects.toThrow(/not a directory/)
    })
})
