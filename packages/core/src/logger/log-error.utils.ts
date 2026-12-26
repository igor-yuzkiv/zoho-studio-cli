const maxCauseDepth = 5

const redacted = '[redacted]'

const secretFieldPattern =
    /^(?:authorization|access[-_]?token|refresh[-_]?token|client[-_]?secret|device[-_]?code|(?:set-)?cookie|password)$/i

const secretPatterns: [RegExp, string][] = [
    [/(Zoho-oauthtoken|Bearer)\s+[^\s"'\\,}]+/gi, `$1 ${redacted}`],
    [/\b1000\.[0-9a-f]{16,}(?:\.[0-9a-f]{16,})?\b/gi, redacted],
    // One header holds several cookies, so everything up to the end of the value goes.
    [/((?:set-)?cookie\\*["']?\s*[:=]\s*)(?:\[[^\]]*\]|\\*"[^"]*"|[^\n"]+)/gi, `$1${redacted}`],
    // Matches a query string, an object dump and JSON, also JSON escaped inside a JSON string.
    [
        /((?:access_?token|refresh_?token|client_?secret|device_?code|password)\\*["']?\s*[:=]\s*\\*["']?)[^\s"'\\&,}\]]+/gi,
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

/** Masks one JSON line by its fields and texts; the result is valid JSON whatever a secret looks like. */
export function redactLogLine(line: string): string {
    const redactValue = (key: string, value: unknown): unknown => {
        if (secretFieldPattern.test(key) && value !== null) {
            return redacted
        }

        return typeof value === 'string' ? redactSecrets(value) : value
    }

    return `${JSON.stringify(JSON.parse(line, redactValue))}\n`
}

/** The text of an error without tokens, secrets and the values of a query string. */
export function redactErrorText(text: string): string {
    return redactSecrets(
        text
            // A quoted address can hold spaces, so it is cut up to its closing quote.
            .replace(/(["'])([^"'\s]*\?)[^"'\s=]+=[^"'\n]*\1/g, `$1$2${redacted}$1`)
            .replace(/(https?:\/\/[^\s?"']+\?)[^\s"')]+/gi, `$1${redacted}`)
            .replace(/(\?)[^\s"'=?]+=[^\s"')]*/g, `$1${redacted}`)
    )
}

function redactSecrets(text: string): string {
    return secretPatterns.reduce((result, [pattern, replacement]) => result.replace(pattern, replacement), text)
}

/**
 * What the log keeps of an error. An HTTP error carries its whole request and response — the access
 * token, cookies and bodies included — so the fields are listed here one by one, and a field a
 * library adds later stays out of the log.
 */
export function serializeLogError(error: unknown, depth = 0): LoggedError {
    if (!(error instanceof Error)) {
        return { type: typeof error, message: redactErrorText(typeof error === 'string' ? error : 'A non-error value was thrown') }
    }

    const { config, response } = error as HttpError
    const code = (error as { code?: unknown }).code
    const zoho = readZohoAnswer(response?.data)

    return {
        type: error.name,
        message: redactErrorText(error.message),
        ...(error.stack ? { stack: redactErrorText(error.stack) } : {}),
        ...(typeof code === 'string' ? { code } : {}),
        ...(config ? { request: { method: (config.method ?? 'get').toUpperCase(), url: requestUrl(config) } } : {}),
        ...(typeof response?.status === 'number' ? { status: response.status } : {}),
        ...(zoho ? { zoho } : {}),
        ...(error.cause !== undefined && depth < maxCauseDepth
            ? { cause: serializeLogError(error.cause, depth + 1) }
            : {}),
    }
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
                ...(typeof message === 'string' ? { message: redactErrorText(message) } : {}),
            }
        }
    }

    return null
}
