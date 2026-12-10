import { join } from 'node:path'

export const workspaceSettingsDirName = '.zoho-studio'

// bunfig resolves a config file by base name, so the extension is kept separate.
export const workspaceSettingsBaseName = 'settings'
export const workspaceSettingsFileName = `${workspaceSettingsBaseName}.json`

export const workspaceSettingsRelativePath = `${workspaceSettingsDirName}/${workspaceSettingsFileName}`

/** The organization snapshot describes the project itself, so it sits next to the settings. */
export const workspaceOrganizationFileName = 'org.json'

export const workspaceOrganizationRelativePath = `${workspaceSettingsDirName}/${workspaceOrganizationFileName}`

/**
 * Snapshots — every artifact a pull downloads — live here. The layout is fixed rather than
 * configurable so that later features can rely on where things are.
 */
export const workspaceDataDirName = 'data'

/** Source — artifacts developed locally — lives apart from snapshots, so a pull never touches it. */
export const workspaceSourceDirName = 'src'

export const logsDirName = 'logs'

/** What each pull changed, one JSON file per run; kept with the logs because it is history, not a snapshot. */
export const pullChangesDirName = 'pulls'

export function resolvePullChangesPath(projectPath: string): string {
    return join(projectPath, logsDirName, pullChangesDirName)
}

/** Migrations are written by hand, so they sit at the project root rather than among the snapshots in `data/`. */
export const migrationsDirName = 'migrations'

export function resolveWorkspaceSettingsDirPath(projectPath: string): string {
    return join(projectPath, workspaceSettingsDirName)
}

export function resolveWorkspaceSettingsPath(projectPath: string): string {
    return join(resolveWorkspaceSettingsDirPath(projectPath), workspaceSettingsFileName)
}

export function resolveWorkspaceOrganizationPath(projectPath: string): string {
    return join(resolveWorkspaceSettingsDirPath(projectPath), workspaceOrganizationFileName)
}

export function resolveWorkspaceDataPath(projectPath: string): string {
    return join(projectPath, workspaceDataDirName)
}

export function resolveWorkspaceSourcePath(projectPath: string): string {
    return join(projectPath, workspaceSourceDirName)
}

export function resolveWorkspaceMigrationsPath(projectPath: string): string {
    return join(projectPath, migrationsDirName)
}

/** Widgets are developed and served elsewhere; this folder holds only how the studio runs and tests them. */
export const widgetsDirName = 'widgets'

export function resolveWorkspaceWidgetsPath(projectPath: string): string {
    return join(projectPath, widgetsDirName)
}
