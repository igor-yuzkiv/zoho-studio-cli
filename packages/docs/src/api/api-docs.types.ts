/** Where Zoho publishes a spec: a git repository, or a zip archive on a documentation page. */
export type ApiSpecSource = { kind: 'git'; url: string } | { kind: 'zip'; url: string }

export interface ApiDocsService {
    /** What the person and the commands call it: `crm`, `desk`, `books`. */
    name: string
    title: string
    source: ApiSpecSource
    /** The folder under the references folder. */
    dirName: string
    /** The folder inside it that holds the spec files. */
    specPath: string
}

export type ApiSpecInstallStatus = 'installed' | 'updated' | 'current' | 'left-alone' | 'failed'

export interface ApiSpecInstallResult {
    service: string
    status: ApiSpecInstallStatus
    detail?: string
}

/** One operation of a spec, as the search index keeps it. */
export interface ApiOperationEntry {
    service: string
    operationId: string
    method: string
    path: string
    scopes: string[]
    summary: string
    /** The spec file, relative to the service's spec folder. */
    file: string
}

export interface ApiOperationField {
    name: string
    type: string
    required: boolean
    description: string
    enum?: unknown[]
    fields: ApiOperationField[]
}

export interface ApiOperationParameter {
    name: string
    in: string
    required: boolean
    description: string
}

export interface ApiOperationResponse {
    status: string
    description: string
    /** Error codes and their meaning, as the spec names them: `INVALID_DATA`, `R801 Resource with same name exists`. */
    codes: string[]
}

export interface ApiOperationCard extends ApiOperationEntry {
    description: string
    parameters: ApiOperationParameter[]
    body: { contentType: string; fields: ApiOperationField[] }[]
    responses: ApiOperationResponse[]
    /** Zoho's own markdown of the operation, when the spec ships one (CRM). */
    markdownPath?: string
}

/** What setup writes for one service and the commands read: every operation, ready to print. */
export interface ApiDocsData {
    formatVersion: number
    /** Of the spec files the data was built from. */
    fingerprint: string
    service: string
    operations: ApiOperationCard[]
}

export type ApiDocsBuildStatus = 'built' | 'current'

export interface ApiDocsUpdateResult {
    service: string
    install: ApiSpecInstallResult
    build?: ApiDocsBuildStatus | 'failed'
    detail?: string
}
