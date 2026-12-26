import { basename, resolve } from 'node:path'

import { resolveWorkspaceOrganizationPath, resolveWorkspaceDataPath } from '@zoho-studio/core'
import { addProfile, listProfiles, readConnection } from '@zoho-studio/core'
import { createCommandLogger, getProjectSettings, listPullChangeRecords, readPullChangeRecord } from '@zoho-studio/core'
import {
    apiDocsServices,
    findApiOperations,
    listApiOperations,
    searchApiOperations,
    summarizeApiDocs,
} from '@zoho-studio/docs'
import { workflowActionTypes } from '@zoho-studio/zoho-crm/workflow-action'
import {
    listLocalWidgets,
    listWidgetScenarios,
    startWidgetEmulator,
    type WidgetEmulator,
} from '@zoho-studio/zoho-crm/widget'

import { readFileTree, readJsonBundle, resolveRequestedPath } from './artifact-files.service'
import {
    artifactGroups,
    findArtifactGroup,
    listGroupArtifacts,
    summarizeArtifactGroup,
} from './artifact-groups.service'
import type {
    ApiError,
    AuthStatus,
    CreateProfileRequest,
    LoginRequest,
    OpenRequest,
    ProfileSummary,
    ProjectInfo,
    PullRequest,
    ServerEvent,
    WidgetSession,
    WidgetSessionRequest,
    WidgetSummary,
} from './browser.types'
import { readGitLog, readGitState, systemGitRunner, type GitRunner } from './git-status.service'
import { isLogLevel, readLogPage } from './log-reader.service'
import { LoginBusyError, LoginSession } from './login-session.service'
import {
    openInProgram,
    OpenRequestError,
    editorProgram,
    systemLauncher,
    type ProgramLauncher,
} from './project-opener.service'
import { PullBusyError, PullRunner } from './pull-runner.service'
import { downloadWidgetBuild } from './widget-build.service'

export type BrowserServerOptions = {
    projectPath: string
    port: number
    /** Serves the page; the browser command passes resolveWebAsset. */
    resolveAsset: (pathname: string) => Promise<Blob | null>
    /** Starts VS Code and the file manager; tests pass a fake. */
    launcher?: ProgramLauncher
    /** Reads the project's git state; tests pass a fake. */
    git?: GitRunner
}

const maxTreeDepth = 8
const maxLogPageSize = 500
const maxGitLogPageSize = 100

export function startBrowserServer({
    projectPath,
    port,
    resolveAsset,
    launcher = systemLauncher,
    git = systemGitRunner,
}: BrowserServerOptions) {
    const pullRunner = new PullRunner(projectPath)
    const loginSession = new LoginSession()
    let widgetEmulator: WidgetEmulator | null = null

    // A separate port keeps widget code off this origin and its API; started only when a widget is opened.
    const useWidgetEmulator = () => (widgetEmulator ??= startWidgetEmulator({ projectPath }))

    const server: ReturnType<typeof Bun.serve> = Bun.serve({
        hostname: '127.0.0.1',
        port,
        // Server-sent event streams stay open for as long as the page does.
        idleTimeout: 0,
        routes: guardRoutes(() => server.port, {
            '/api/project': async () => Response.json(await readProjectInfo(projectPath, launcher)),

            '/api/groups': async () =>
                Response.json(
                    await Promise.all(artifactGroups.map((group) => summarizeArtifactGroup(projectPath, group)))
                ),

            '/api/artifacts': async () =>
                Response.json(
                    (await Promise.all(artifactGroups.map((group) => listGroupArtifacts(projectPath, group)))).flat()
                ),

            '/api/tree': async (request) => {
                const url = new URL(request.url)
                const depth = Math.min(Number(url.searchParams.get('depth') ?? 1), maxTreeDepth)
                const tree = await readFileTree(projectPath, url.searchParams.get('path') ?? '', depth)

                return tree ? Response.json(tree) : apiError('Not found', 404)
            },

            '/api/file': async (request) => {
                const file = Bun.file(
                    resolveRequestedPath(projectPath, new URL(request.url).searchParams.get('path') ?? '')
                )

                // Served as text: an .html or .svg artifact must not run as a page on this origin.
                return (await file.exists())
                    ? new Response(file, {
                          headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff' },
                      })
                    : apiError('Not found', 404)
            },

            '/api/json': async (request) =>
                Response.json(await readJsonBundle(projectPath, new URL(request.url).searchParams.get('path') ?? '')),

            '/api/pulls': {
                GET: () => Response.json(pullRunner.recentRuns),
                POST: async (request) => {
                    const pullRequest = (await request.json()) as PullRequest
                    const groups = pullRequest.groups.map((id) => findArtifactGroup(pullRequest.area, id))
                    const unknownIndex = groups.findIndex((group) => !group)

                    if (groups.length === 0) {
                        return apiError('A pull needs at least one group.', 400)
                    }

                    if (unknownIndex !== -1) {
                        return apiError(`Unknown group ${pullRequest.area}/${pullRequest.groups[unknownIndex]}`, 404)
                    }

                    try {
                        return Response.json(pullRunner.start(groups.filter((group) => group !== undefined), pullRequest.options ?? {}), { status: 202 })
                    } catch (error) {
                        if (error instanceof PullBusyError) {
                            return apiError(error.message, 409)
                        }

                        throw error
                    }
                },
            },

            '/api/pulls/changes': async (request) => {
                const runId = new URL(request.url).searchParams.get('run')

                if (runId === null) {
                    return Response.json(await listPullChangeRecords(projectPath))
                }

                const record = await readPullChangeRecord(projectPath, runId)

                return record ? Response.json(record) : apiError('Not found', 404)
            },

            '/api/pulls/changes/latest': async () =>
                Response.json((await listPullChangeRecords(projectPath))[0] ?? null),

            '/api/logs': async (request) => {
                const { searchParams } = new URL(request.url)
                const level = searchParams.get('level')
                const { settings } = await getProjectSettings(projectPath)

                return Response.json(
                    await readLogPage(resolve(projectPath, settings.logs.file), {
                        before: searchParams.get('before'),
                        limit: Math.min(Math.max(1, Number(searchParams.get('limit')) || 100), maxLogPageSize),
                        minLevel: isLogLevel(level) ? level : null,
                        command: searchParams.get('command'),
                        runId: searchParams.get('run'),
                    })
                )
            },

            '/api/profiles': {
                GET: async () => Response.json(summarizeProfiles(await listProfiles())),
                POST: async (request) => {
                    const { name, clientId, clientSecret } = (await request.json()) as Partial<CreateProfileRequest>

                    if (!isFilled(name) || !isFilled(clientId) || !isFilled(clientSecret)) {
                        return apiError('A profile needs a name, a client id, and a client secret.', 400)
                    }

                    if ((await listProfiles()).some((profile) => profile.name === name.trim())) {
                        return apiError(`A profile named "${name.trim()}" already exists.`, 409)
                    }

                    const profile = { name: name.trim(), clientId: clientId.trim(), clientSecret: clientSecret.trim() }
                    await addProfile(profile)

                    return Response.json(summarizeProfiles([profile])[0], { status: 201 })
                },
            },

            '/api/login': {
                GET: () => Response.json(loginSession.state),
                POST: async (request) => {
                    const { profile } = (await request.json()) as Partial<LoginRequest>

                    if (!isFilled(profile)) {
                        return apiError('A login needs a profile.', 400)
                    }

                    try {
                        return Response.json(loginSession.start({ profile }), { status: 202 })
                    } catch (error) {
                        if (error instanceof LoginBusyError) {
                            return apiError(error.message, 409)
                        }

                        throw error
                    }
                },
            },

            '/api/events': (request) => streamEvents(request, pullRunner, loginSession),

            '/api/docs/api/services': async () => Response.json(await summarizeApiDocs()),

            '/api/docs/api/operations': async (request) => {
                const url = new URL(request.url)
                const service = url.searchParams.get('service') || undefined
                const query = url.searchParams.get('q')?.trim()
                if (service && !apiDocsServices.some((candidate) => candidate.name === service)) {
                    return apiError(`Unknown service "${service}"`, 400)
                }

                try {
                    if (query)
                        return Response.json(
                            await searchApiOperations(query.split(/\s+/), { service, limit: docsSearchLimit })
                        )
                    if (!service) return apiError('Pass a service or a query', 400)
                    return Response.json(await listApiOperations(service))
                } catch (error) {
                    return apiError(error instanceof Error ? error.message : String(error), 409)
                }
            },

            '/api/docs/api/operation': async (request) => {
                const url = new URL(request.url)
                const service = url.searchParams.get('service') ?? ''
                if (!apiDocsServices.some((candidate) => candidate.name === service))
                    return apiError(`Unknown service "${service}"`, 400)

                try {
                    const [card] = await findApiOperations(url.searchParams.get('id') ?? '', { service })
                    return card ? Response.json(card) : apiError('Not found', 404)
                } catch (error) {
                    return apiError(error instanceof Error ? error.message : String(error), 409)
                }
            },

            '/api/git': async () => Response.json(await readGitState(projectPath, git)),

            '/api/git/log': async (request) => {
                const url = new URL(request.url)
                const skip = Math.max(0, Number(url.searchParams.get('skip') ?? 0) || 0)
                const limit = Math.min(
                    Math.max(1, Number(url.searchParams.get('limit') ?? 30) || 30),
                    maxGitLogPageSize
                )

                return Response.json(await readGitLog(projectPath, { skip, limit }, git))
            },

            '/api/open': {
                POST: async (request) => {
                    try {
                        await openInProgram(projectPath, (await request.json()) as Partial<OpenRequest>, launcher)
                        return new Response(null, { status: 204 })
                    } catch (error) {
                        if (error instanceof OpenRequestError) {
                            return apiError(error.message, error.status)
                        }

                        throw error
                    }
                },
            },

            '/api/widgets': async () => Response.json(await readWidgetSummaries(projectPath)),

            '/api/widgets/crm/build': async (request) => {
                const download = await downloadWidgetBuild(projectPath, new URL(request.url).searchParams.get('path') ?? '')

                return download.ok
                    ? new Response(download.bytes, {
                          headers: {
                              'Content-Type': 'application/zip',
                              'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(download.fileName)}`,
                          },
                      })
                    : apiError(download.error, download.status)
            },

            '/api/widgets/sessions': {
                POST: async (request) => {
                    const { widget, scenario } = (await request.json()) as Partial<WidgetSessionRequest>

                    if (!isFilled(widget)) {
                        return apiError('A widget session needs a widget.', 400)
                    }

                    const emulator = useWidgetEmulator()
                    const session = await emulator.createSession(widget, isFilled(scenario) ? scenario : undefined)

                    return Response.json({
                        id: session.id,
                        url: session.url,
                        origin: emulator.origin,
                        scenario: session.scenario,
                    } satisfies WidgetSession)
                },
            },

            '/api/*': () => apiError('Not found', 404),
        }),

        fetch: async (request) => {
            const asset = await resolveAsset(new URL(request.url).pathname)

            return asset ? new Response(asset) : new Response('Not found', { status: 404 })
        },

        error: async (error) => {
            const logger = await createCommandLogger('browser').catch(() => null)
            logger?.error({ err: error }, 'A request of the page failed')

            return apiError(error.message, 400)
        },
    })

    // Widgets started with their `run` command outlive this process unless stopped on the way out.
    return Object.assign(server, { stopWidgets: async () => widgetEmulator?.stop() })
}

type RouteHandler = (request: Bun.BunRequest) => Response | Promise<Response>
type Route = RouteHandler | Partial<Record<'GET' | 'POST', RouteHandler>>

/**
 * The API can empty folders under data/ and start a login, and any page open in the same browser can
 * send requests to 127.0.0.1. Only the app's own page is answered: the Host must name this server
 * (which defeats DNS rebinding), a cross-site Origin is refused, and a POST must declare JSON, which
 * a cross-site form or no-preflight fetch cannot do.
 */
function guardRoutes<TRoutes extends Record<string, Route>>(
    currentPort: () => number | undefined,
    routes: TRoutes
): TRoutes {
    const guard =
        (handler: RouteHandler): RouteHandler =>
        (request) => {
            const refusal = refuseForeignRequest(request, currentPort())

            return refusal ?? handler(request)
        }

    return Object.fromEntries(
        Object.entries(routes).map(([path, route]) => [
            path,
            typeof route === 'function'
                ? guard(route)
                : Object.fromEntries(Object.entries(route).map(([method, handler]) => [method, guard(handler)])),
        ])
    ) as TRoutes
}

export function refuseForeignRequest(request: Request, port: number | undefined): Response | null {
    const ownHosts = [`127.0.0.1:${port}`, `localhost:${port}`]
    const origin = request.headers.get('Origin')

    if (!ownHosts.includes(request.headers.get('Host') ?? '')) {
        return apiError('Unknown host', 403)
    }

    if (origin && !ownHosts.some((host) => origin === `http://${host}`)) {
        return apiError('Cross-origin requests are refused', 403)
    }

    if (request.method === 'POST' && !request.headers.get('Content-Type')?.startsWith('application/json')) {
        return apiError('Expected a JSON request', 415)
    }

    return null
}

async function readWidgetSummaries(projectPath: string): Promise<WidgetSummary[]> {
    return Promise.all(
        (await listLocalWidgets(projectPath)).map(async (widget) => ({
            name: widget.name,
            url: widget.url,
            location: widget.location ?? null,
            defaultScenario: widget.defaultScenario ?? null,
            scenarios: await listWidgetScenarios(projectPath, widget.name),
        }))
    )
}

async function readProjectInfo(projectPath: string, launcher: ProgramLauncher): Promise<ProjectInfo> {
    const organizationFile = Bun.file(resolveWorkspaceOrganizationPath(projectPath))

    return {
        name: basename(projectPath),
        projectPath,
        dataPath: resolveWorkspaceDataPath(projectPath),
        organization: (await organizationFile.exists()) ? await organizationFile.json() : null,
        auth: await readAuthStatus(projectPath),
        workflowActionTypes: [...workflowActionTypes],
        editorAvailable: launcher.has(editorProgram),
    }
}

/** A key shared with another project's path reads as not logged in rather than failing the whole page. */
async function readAuthStatus(projectPath: string): Promise<AuthStatus> {
    const tokens = await readConnection(projectPath).catch(() => null)

    return tokens?.refreshToken ? 'authorized' : 'missing'
}

function summarizeProfiles(profiles: ProfileSummary[]): ProfileSummary[] {
    return profiles.map(({ name, clientId }) => ({ name, clientId }))
}

function isFilled(value: unknown): value is string {
    return typeof value === 'string' && value.trim() !== ''
}

function streamEvents(request: Request, pullRunner: PullRunner, loginSession: LoginSession): Response {
    let unsubscribe = () => {}

    const stream = new ReadableStream<string>({
        start(controller) {
            const send = (event: ServerEvent) => controller.enqueue(`data: ${JSON.stringify(event)}\n\n`)

            const unsubscribeFromPulls = pullRunner.subscribe((run) => send({ type: 'pull', run }))
            const unsubscribeFromLogin = loginSession.subscribe((state) => send({ type: 'login', state }))

            unsubscribe = () => {
                unsubscribeFromPulls()
                unsubscribeFromLogin()
            }
            request.signal.addEventListener('abort', () => {
                unsubscribe()
                controller.close()
            })
        },
        cancel: () => unsubscribe(),
    })

    return new Response(stream, {
        headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' },
    })
}

/** The browser lists what a query finds in one scroll, more than the CLI's ten lines. */
const docsSearchLimit = 200

function apiError(message: string, status: number): Response {
    return Response.json({ error: message } satisfies ApiError, { status })
}
