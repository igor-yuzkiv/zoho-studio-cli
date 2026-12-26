import type {
    ApiDocsServiceSummary,
    ApiError,
    ApiOperationCard,
    ApiOperationEntry,
    ArtifactGroupSummary,
    ArtifactIndexEntry,
    CreateProfileRequest,
    FileEntry,
    GitCommit,
    GitState,
    JsonBundle,
    LogLevel,
    LogPage,
    LoginRequest,
    LoginState,
    OpenRequest,
    ProfileSummary,
    ProjectInfo,
    PullChangeRecord,
    PullRequest,
    WidgetSession,
    WidgetSessionRequest,
    WidgetSummary,
    PullRun,
    ServerEvent,
} from '@cli/commands/browser/browser.types'

export class ApiRequestError extends Error {
    constructor(
        message: string,
        readonly status: number
    ) {
        super(message)
    }
}

async function request<TResult>(path: string, init?: RequestInit): Promise<TResult> {
    const response = await fetch(path, init)

    if (!response.ok) {
        const body = (await response.json().catch(() => null)) as ApiError | null
        throw new ApiRequestError(body?.error ?? response.statusText, response.status)
    }

    return response.json() as Promise<TResult>
}

// The server refuses a POST that does not declare JSON; see refuseForeignRequest.
const jsonHeaders = { 'Content-Type': 'application/json' }

function withPath(endpoint: string, path: string, extra: Record<string, string> = {}): string {
    return `${endpoint}?${new URLSearchParams({ path, ...extra })}`
}

export const api = {
    getProject: () => request<ProjectInfo>('api/project'),
    getGroups: () => request<ArtifactGroupSummary[]>('api/groups'),
    getArtifacts: () => request<ArtifactIndexEntry[]>('api/artifacts'),
    searchApiOperations: (query: string) =>
        request<ApiOperationEntry[]>(`api/docs/api/operations?${new URLSearchParams({ q: query })}`),
    getApiDocsServices: () => request<ApiDocsServiceSummary[]>('api/docs/api/services'),
    getApiOperations: (service: string, query: string) =>
        request<ApiOperationEntry[]>(
            `api/docs/api/operations?${new URLSearchParams(query ? { service, q: query } : { service })}`
        ),
    getApiOperation: (service: string, id: string) =>
        request<ApiOperationCard>(`api/docs/api/operation?${new URLSearchParams({ service, id })}`),
    getTree: (path: string, depth = 1) => request<FileEntry>(withPath('api/tree', path, { depth: String(depth) })),
    getJson: (path: string) => request<JsonBundle>(withPath('api/json', path)),
    getFileText: async (path: string) => {
        const response = await fetch(withPath('api/file', path))

        if (!response.ok) {
            throw new ApiRequestError(response.statusText, response.status)
        }

        return response.text()
    },
    getGit: () => request<GitState>('api/git'),
    getGitLog: (skip: number, limit = 30) =>
        request<GitCommit[]>(`api/git/log?${new URLSearchParams({ skip: String(skip), limit: String(limit) })}`),
    getPulls: () => request<PullRun[]>('api/pulls'),
    getPullChangeRecords: () => request<PullChangeRecord[]>('api/pulls/changes'),
    getLogs: (before: string | null, filters: LogFilters = {}, limit = 100) => {
        const given = Object.entries({ before, ...filters }).filter((entry): entry is [string, string] => !!entry[1])

        return request<LogPage>(`api/logs?${new URLSearchParams([['limit', String(limit)], ...given])}`)
    },
    getLogin: () => request<LoginState>('api/login'),
    startLogin: (loginRequest: LoginRequest) =>
        request<LoginState>('api/login', { method: 'POST', headers: jsonHeaders, body: JSON.stringify(loginRequest) }),
    getProfiles: () => request<ProfileSummary[]>('api/profiles'),
    createProfile: (profile: CreateProfileRequest) =>
        request<ProfileSummary>('api/profiles', {
            method: 'POST',
            headers: jsonHeaders,
            body: JSON.stringify(profile),
        }),
    getWidgets: () => request<WidgetSummary[]>('api/widgets'),
    /** The package of a pulled CRM widget hosted by Zoho, fetched through the server with the project's token. */
    getCrmWidgetBuild: async (path: string) => {
        const response = await fetch(withPath('api/widgets/crm/build', path))

        if (!response.ok) {
            const body = (await response.json().catch(() => null)) as ApiError | null
            throw new ApiRequestError(body?.error ?? response.statusText, response.status)
        }

        return response.blob()
    },
    openWidgetSession: (sessionRequest: WidgetSessionRequest) =>
        request<WidgetSession>('api/widgets/sessions', {
            method: 'POST',
            headers: jsonHeaders,
            body: JSON.stringify(sessionRequest),
        }),
    open: async (openRequest: OpenRequest) => {
        await fetch('api/open', { method: 'POST', headers: jsonHeaders, body: JSON.stringify(openRequest) }).then(
            async (response) => {
                if (!response.ok) {
                    const body = (await response.json().catch(() => null)) as ApiError | null
                    throw new ApiRequestError(body?.error ?? response.statusText, response.status)
                }
            }
        )
    },
    startPull: (pullRequest: PullRequest) =>
        request<PullRun>('api/pulls', { method: 'POST', headers: jsonHeaders, body: JSON.stringify(pullRequest) }),
}

export type LogFilters = {
    /** Entries of this level and the more severe ones. */
    level?: LogLevel | null
    command?: string | null
    /** The id of a pull record. */
    run?: string | null
}

export function subscribeToServerEvents(listener: (event: ServerEvent) => void): () => void {
    const source = new EventSource('api/events')
    source.onmessage = (message) => listener(JSON.parse(message.data) as ServerEvent)

    return () => source.close()
}
