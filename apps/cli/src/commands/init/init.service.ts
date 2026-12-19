import { mkdir, stat } from 'node:fs/promises'
import { dirname, join } from 'node:path'

import { resolveStudioVersionPath, studioVersionRelativePath, workspaceSettingsFileName, resolveWorkspaceSettingsDirPath, resolveWorkspaceSettingsPath } from '@zoho-studio/core'
import { defaultProjectSettings, saveProjectSettings } from '@zoho-studio/core'

import { version as studioVersion } from '../../../../../package.json'

import { initializeProjectGit } from './init-git.service'
import { templateFiles } from './template.manifest'
import type { InitializeProjectOptions, InitializeProjectResult, TemplateFileResult } from './init.types'

export async function initializeProject(
    projectPath: string,
    { force = false, gitExecutable = 'git' }: InitializeProjectOptions = {}
): Promise<InitializeProjectResult> {
    await assertPathIsNotAFile(projectPath)
    await mkdir(projectPath, { recursive: true })
    await assertPathIsNotAFile(resolveWorkspaceSettingsDirPath(projectPath))

    if ((await Bun.file(resolveWorkspaceSettingsPath(projectPath)).exists()) && !force) {
        throw new Error(
            `${workspaceSettingsFileName} already exists in ${projectPath}. ` +
                'Re-run with --force to reset it to the defaults.'
        )
    }

    const copied = [...(await copyTemplateFiles(projectPath)), await recordStudioVersion(projectPath)]

    await saveProjectSettings(projectPath, defaultProjectSettings)

    return { templateFiles: copied, git: initializeProjectGit(projectPath, gitExecutable) }
}

/**
 * An existing file is never overwritten, with or without `--force`: the user owns everything the
 * template handed them, and the pulled artifacts live in the same tree.
 */
async function copyTemplateFiles(projectPath: string): Promise<TemplateFileResult[]> {
    const results: TemplateFileResult[] = []

    for (const { embeddedPath, destination } of templateFiles) {
        const targetPath = join(projectPath, destination)

        if (await Bun.file(targetPath).exists()) {
            results.push({ path: destination, outcome: 'skipped' })
            continue
        }

        await mkdir(dirname(targetPath), { recursive: true })
        await Bun.write(targetPath, Bun.file(embeddedPath))

        results.push({ path: destination, outcome: 'created' })
    }

    return results
}

/** Kept when present: after the first init it is the upgrade's record, not init's. */
async function recordStudioVersion(projectPath: string): Promise<TemplateFileResult> {
    const versionPath = resolveStudioVersionPath(projectPath)

    if (await Bun.file(versionPath).exists()) {
        return { path: studioVersionRelativePath, outcome: 'skipped' }
    }

    await Bun.write(versionPath, `${studioVersion}\n`)

    return { path: studioVersionRelativePath, outcome: 'created' }
}

async function assertPathIsNotAFile(path: string): Promise<void> {
    const pathStats = await statOrNull(path)

    if (pathStats && !pathStats.isDirectory()) {
        throw new Error(`Target path is not a directory: ${path}`)
    }
}

async function statOrNull(path: string) {
    try {
        return await stat(path)
    } catch (error) {
        if ((error as { code?: string }).code === 'ENOENT') {
            return null
        }

        throw error
    }
}
