const maxCauseDepth = 5

const redacted = '[redacted]'

const secretPatterns: [RegExp, string][] = [
    [/(Zoho-oauthtoken|Bearer)\s+[^\s"'\\,}]+/gi, `$1 ${redacted}`],
    [/\b1000\.[0-9a-f]{16,}(?:\.[0-9a-f]{16,})?\b/gi, redacted],
    // Matches a query string, an object dump and JSON, also JSON escaped inside a JSON string.
    [
        /((?:access_?token|refresh_?token|client_?secret|device_?code|set-cookie|cookie|password)\\*["']?\s*[:=]\s*\\*["']?)[^\s"'\\&,}\]]+/gi,
        `$1${redacted}`,
    ],
]

export type LoggedError = {
    type: string
    message: string
    stack?: string
    code?: string
    request?: { method: string; url: string }
    status?: number
    zoho?: { code?: string; message?: string }
    cause?: LoggedError
}

type HttpError = Error & {
    config?: { method?: string; baseURL?: string; url?: string; params?: unknown }
    response?: { status?: number; data?: unknown }
}

/** Replaces tokens and secrets in a text; every other character stays, so a JSON line remains valid JSON. */
export function redactSecrets(text: string): string {
    return secretPatterns.reduce((result, [pattern, replacement]) => result.replace(pattern, replacement), text)
}

/**
 * What the log keeps of an error. An HTTP error carries its whole request and response — the access
 * token, cookies and bodies included — so the fields are listed here one by one, and a field a
 * library adds later stays out of the log.
 */
export function serializeLogError(error: unknown, depth = 0): LoggedError {
    if (!(error instanceof Error)) {
        return { type: typeof error, message: cleanText(typeof error === 'string' ? error : 'A non-error value was thrown') }
    }

    const { config, response } = error as HttpError
    const code = (error as { code?: unknown }).code
    const zoho = readZohoAnswer(response?.data)

    return {
        type: error.name,
        message: cleanText(error.message),
        ...(error.stack ? { stack: cleanText(error.stack) } : {}),
        ...(typeof code === 'string' ? { code } : {}),
        ...(config ? { request: { method: (config.method ?? 'get').toUpperCase(), url: requestUrl(config) } } : {}),
        ...(typeof response?.status === 'number' ? { status: response.status } : {}),
        ...(zoho ? { zoho } : {}),
        ...(error.cause !== undefined && depth < maxCauseDepth
            ? { cause: serializeLogError(error.cause, depth + 1) }
            : {}),
    }
}

function cleanText(text: string): string {
    return redactSecrets(text.replace(/(https?:\/\/[^\s?"']+\?)[^\s"')]+/gi, `$1${redacted}`))
}

function requestUrl({ baseURL = '', url = '', params }: NonNullable<HttpError['config']>): string {
    const [path = '', query = ''] = url.split('?', 2)
    const isAbsolute = /^[a-z][a-z\d+.-]*:\/\//i.test(path)
    const address = isAbsolute || !baseURL ? path : `${baseURL.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`
    const names = [
        ...new URLSearchParams(query).keys(),
        ...(params && typeof params === 'object'
            ? params instanceof URLSearchParams
                ? params.keys()
                : Object.keys(params)
            : []),
    ]

    return names.length > 0 ? `${address}?${names.map((name) => `${name}=…`).join('&')}` : address
}

/** Zoho answers either `{ code, message }` or a list of them under `data`, `functions` and the like. */
function readZohoAnswer(body: unknown): LoggedError['zoho'] | null {
    if (!body || typeof body !== 'object') {
        return null
    }

    const candidates = [body, ...Object.values(body).flatMap((value) => (Array.isArray(value) ? [value[0]] : []))]

    for (const candidate of candidates) {
        const { code, message } = (candidate ?? {}) as { code?: unknown; message?: unknown }

        if (typeof code === 'string' || typeof message === 'string') {
            return {
                ...(typeof code === 'string' ? { code } : {}),
                ...(typeof message === 'string' ? { message: cleanText(message) } : {}),
            }
        }
    }

    return null
}
