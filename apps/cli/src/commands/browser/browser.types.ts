/**
 * The HTTP contract between the browser command and the single-page app. The app imports these
 * types directly, so this file must stay free of runtime imports.
 */

export type AreaId = 'crm'

/** `id` pulls one artifact; every group takes it, so `options` of a group lists only the others. */
export type PullOptionName = 'module' | 'type' | 'id'

export type ArtifactGroupSummary = {
    area: AreaId
    id: string
    label: string
    /** The CLI command that pulls this group, without the binary name. */
    command: string
    options: PullOptionName[]
    /** Relative to the project's `data/`. */
    relativePath: string
    absolutePath: string
    /** A function, client script or static resource owns its folder: any file in it belongs to the artifact. */
    artifactOwnsFolder: boolean
    /** Null until the group has been pulled at least once. */
    count: number | null
    /** ISO time of the newest file in the group. */
    pulledAt: string | null
}

/** One artifact in the page's global search; `path` is the artifact's file, relative to the project's `data/`. */
export type ArtifactIndexEntry = {
    area: AreaId
    group: string
    name: string
    path: string
}

/** Authorized means a refresh token is stored; whether Zoho still accepts it shows on the next request. */
export type AuthStatus = 'authorized' | 'missing'

/** A stored credential profile as the page sees it; the client secret never leaves the server. */
export type ProfileSummary = {
    name: string
    clientId: string
}

export type CreateProfileRequest = {
    name: string
    clientId: string
    clientSecret: string
}

export type LoginRequest = {
    profile: string
}

export type ProjectInfo = {
    name: string
    projectPath: string
    dataPath: string
    organization: Record<string, unknown> | null
    auth: AuthStatus
    workflowActionTypes: string[]
    /** Whether the `code` command of VS Code is on PATH, so `POST /api/open` can open the editor. */
    editorAvailable: boolean
}

export type OpenTarget = 'editor' | 'folder'

/** `path` is relative to the project root; an empty string is the project itself. `line` applies to a file in the editor. */
export type OpenRequest = {
    target: OpenTarget
    path: string
    line?: number
}

/** One uncommitted file: modified, added (staged or untracked), deleted, or renamed. */
export type GitChangeStatus = 'M' | 'A' | 'D' | 'R' | 'U'

export type GitChange = {
    status: GitChangeStatus
    /** Relative to the project root, with `/` separators. */
    path: string
}

/** `GET /api/git`; `available` is false when the project is not in a git repository or git is missing. */
export type GitState =
    | { available: false }
    | {
          available: true
          branch: string | null
          upstream: string | null
          /** Commits to push and to pull; zero without an upstream. */
          ahead: number
          behind: number
          changes: GitChange[]
      }

export type GitCommit = {
    hash: string
    shortHash: string
    subject: string
    author: string
    date: string
    /** False for a commit the upstream does not have yet. */
    pushed: boolean
}

export type FileEntry = {
    name: string
    /** Relative to the project's `data/`, with `/` separators. */
    path: string
    absolutePath: string
    kind: 'file' | 'directory'
    size: number
    modifiedAt: string
    children?: FileEntry[]
}

/** Every JSON file under a directory, keyed by its path relative to the project's `data/`. */
export type JsonBundle = Record<string, unknown>

export type PullRequest = {
    area: AreaId
    /** Pulled one after another, as one run. */
    groups: string[]
    options: Partial<Record<PullOptionName, string>>
}

export type PullRunStatus = 'running' | 'done' | 'partial' | 'failed'

export type PullRun = {
    /** Also the id of the change record the run saves and the `run` filter of `GET /api/logs`. */
    id: string
    area: AreaId
    groups: string[]
    command: string
    status: PullRunStatus
    /** Labels of the groups still to come. */
    pendingGroups: string[]
    /** Items of the group being pulled, like `completed`. */
    total: number
    completed: number
    currentItem: string | null
    log: string[]
    startedAt: string
    finishedAt: string | null
    /** The pull failed because the project has no usable tokens; logging in again should fix it. */
    authRequired: boolean
}

export type LoginState =
    | { status: 'idle' }
    | { status: 'starting' }
    | { status: 'waiting'; verificationUrl: string; userCode: string; expiresAt: string }
    | {
          status: 'done'
          profile: string
          warning: string | null
          organizationError: string | null
      }
    | { status: 'failed'; message: string }

/** Server-sent events on `/api/events`; `data` is the JSON of the matching payload. */
export type ServerEvent = { type: 'pull'; run: PullRun } | { type: 'login'; state: LoginState }

export type LogLevel = 'trace' | 'debug' | 'info' | 'warn' | 'error' | 'fatal'

export type LogEntry = {
    /** The day of the log file and the line in it, `2026-12-26:14`; unique across the files. */
    id: string
    time: string | null
    level: LogLevel
    command: string | null
    /** The run that wrote the line, the id of its pull record; null for a line written outside a run. */
    runId: string | null
    message: string
    /** Every other field of the pino line. */
    details: Record<string, unknown>
}

export type LogPage = {
    /** The newest daily file. */
    filePath: string
    /** Newest first. */
    entries: LogEntry[]
    /** Pass as `before` to read the next, older page; null when nothing older matches. */
    nextCursor: string | null
    /** Every command the log mentions, on the first page only; null on the later ones. */
    commands: string[] | null
}

export type ApiError = { error: string }

export type WidgetSummary = {
    name: string
    url: string
    location: string | null
    defaultScenario: string | null
    scenarios: string[]
}

export type WidgetSessionRequest = {
    widget: string
    scenario?: string
}

/** The harness runs on the emulator's own origin, so the page checks messages against `origin`. */
export type WidgetSession = {
    id: string
    url: string
    origin: string
    scenario: string | null
}

/** One SDK call as the harness reports it to the page. */
export type WidgetCall = {
    at: string
    method: string
    args: Record<string, unknown>
    ok: boolean
    response?: unknown
    error?: unknown
}

export type { ApiDocsServiceSummary, ApiOperationCard, ApiOperationEntry, ApiOperationField } from '@zoho-studio/docs'

export type {
    PullChangeItem,
    PullChangeRecord,
    PullChangeStatus,
    PullGroupChanges,
    PullGroupError,
    PullGroupStatus,
} from '@zoho-studio/core'
