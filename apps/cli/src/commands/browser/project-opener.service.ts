import { realpath, stat } from 'node:fs/promises'
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path'

import type { OpenRequest, OpenTarget } from './browser.types'

/** Starts programs on the machine; tests pass a fake so no editor or file manager opens. */
export type ProgramLauncher = {
    platform: NodeJS.Platform
    /** Whether a program is on PATH. */
    has: (program: string) => boolean
    /** Starts a program without waiting for it to exit. */
    launch: (command: string[]) => void
}

export const systemLauncher: ProgramLauncher = {
    platform: process.platform,
    has: (program) => Bun.which(program) !== null,
    launch: (command) => {
        Bun.spawn(command, { stdin: 'ignore', stdout: 'ignore', stderr: 'ignore', detached: true }).unref()
    },
}

export const editorProgram = 'code'

export class OpenRequestError extends Error {
    constructor(
        message: string,
        readonly status: number
    ) {
        super(message)
    }
}

export async function openInProgram(projectPath: string, request: Partial<OpenRequest>, launcher: ProgramLauncher) {
    if (request.target !== 'editor' && request.target !== 'folder') {
        throw new OpenRequestError('The target must be "editor" or "folder".', 400)
    }

    if (request.line !== undefined && !(Number.isInteger(request.line) && request.line > 0)) {
        throw new OpenRequestError('The line must be a positive whole number.', 400)
    }

    const { absolutePath, isDirectory } = await resolveProjectPath(projectPath, request.path)
    const command = buildOpenCommand(request.target, absolutePath, isDirectory, launcher.platform, request.line)

    const [program] = command as [string, ...string[]]

    if (!launcher.has(program)) {
        throw new OpenRequestError(missingProgramMessage(request.target, program, launcher.platform), 409)
    }

    launcher.launch(command)
}

export function buildOpenCommand(
    target: OpenTarget,
    absolutePath: string,
    isDirectory: boolean,
    platform: NodeJS.Platform,
    line?: number
): string[] {
    if (target === 'editor') {
        return !isDirectory && line ? [editorProgram, '-g', `${absolutePath}:${line}`] : [editorProgram, absolutePath]
    }

    if (platform === 'darwin') {
        return isDirectory ? ['open', absolutePath] : ['open', '-R', absolutePath]
    }

    return ['xdg-open', isDirectory ? absolutePath : dirname(absolutePath)]
}

function missingProgramMessage(target: OpenTarget, program: string, platform: NodeJS.Platform): string {
    if (target === 'editor') {
        return platform === 'darwin'
            ? 'The "code" command is not on PATH. In VS Code, run "Shell Command: Install \'code\' command in PATH" from the Command Palette, then restart zoho-studio browser.'
            : 'The "code" command is not on PATH. Install VS Code with its "code" command line tool and make sure "code" is on PATH, then restart zoho-studio browser.'
    }

    return `"${program}" is not on PATH, so the folder cannot be shown in the file manager.`
}

/** Symlinks are followed before the check, so a link inside the project cannot reach a file outside it. */
async function resolveProjectPath(projectPath: string, requestedPath: unknown) {
    if (typeof requestedPath !== 'string' || isAbsolute(requestedPath) || requestedPath.split(/[\\/]/).includes('..')) {
        throw new OpenRequestError('The path must be relative to the project and stay inside it.', 400)
    }

    const root = await realpath(projectPath)
    const absolutePath = await realpath(resolve(root, requestedPath)).catch(() => null)

    if (!absolutePath) {
        throw new OpenRequestError(`Not found: ${requestedPath}`, 404)
    }

    const fromRoot = relative(root, absolutePath)

    if (fromRoot.startsWith(`..${sep}`) || fromRoot === '..' || isAbsolute(fromRoot)) {
        throw new OpenRequestError('The path must be relative to the project and stay inside it.', 400)
    }

    return { absolutePath, isDirectory: (await stat(absolutePath)).isDirectory() }
}
