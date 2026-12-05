/** Where Zoho publishes a spec: a git repository, or a zip archive on a documentation page. */
export type ApiSpecSource = { kind: 'git'; url: string } | { kind: 'zip'; url: string }

export interface ApiSpecService {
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
