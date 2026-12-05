# Diagnostic log of a widget

What a widget's diagnostic log has to do, an architecture to propose, and a few examples. A widget fails in the real CRM in ways a local run does not show; with the log, the person opens it, copies the text and pastes it, and the cause is seen from one line per call instead of from the browser's DevTools. Write it in the widget's own framework, structure and code style — the examples show the idea, not the code to copy.

## Requirements

- **One line per Zoho call**: time, service (`CRM` or the connection's name), the SDK method or the HTTP method and path, the result — status or `ok` — and, for a failure, Zoho's error code and message.
- **The raw rejection on an error line**, next to the parsed one. Zoho's error shapes are not what the docs say: `zrc` rejects with `{ error, request, response }`, with the status in `response.status` and Zoho's answer in `response.data`; SDK methods reject with `{ code, message, details }`; WorkDrive answers errors as JSON:API (`errors[0].id`, `errors[0].title`). A parser that knows only one shape shows "Unknown error", and only the raw value tells what came.
- **Uncaught errors** (`window` `error` and `unhandledrejection`) go to the log too.
- **Opened in the deployed widget without a rebuild**: a button in a corner that shows the number of errors, and a hotkey such as `Ctrl+Shift+D`. A log that needs a special build mode costs another build, upload and reload in Zoho for every look.
- **Copy** puts the whole log on the clipboard as text. In the CRM's iframe the clipboard may be refused; then show the text so it can be selected.
- **No secrets and no client data**: cut OAuth tokens out of lines, do not log request bodies or file contents; a line of the widget's own can add a detail that matters.
- **Bounded**: the last few hundred lines, in memory only.

## Architecture to propose

- A **log store** with no UI: `info(text)`, `error(text, cause)`, the text of all lines, the error count, and a way to subscribe to changes.
- **Call wrappers** in the place the widget already calls Zoho from — its API layer or services: every `zrc` and SDK call goes through a wrapper that writes the line and rethrows. When the widget has no such place, propose one rather than wrapping calls in components.
- An **error describer**: one function that turns any rejection into `status code message`, used by the wrappers and by the widget's own error messages, so what the person sees on screen and in the log is the same.
- A **panel** in the widget's UI framework, mounted once at the root, reading the store.

## Examples

Parsing a rejection of either shape:

```ts
export function describeError(error: any): string {
    const status = error?.status ?? error?.response?.status
    const body = error?.details ?? error?.response?.data ?? error?.data ?? error
    const code = body?.code ?? body?.errors?.[0]?.id ?? ''
    const message = body?.message ?? body?.errors?.[0]?.title ?? (error instanceof Error ? error.message : '')
    return [status, code, message].filter(Boolean).join(' ') || 'Unknown error'
}
```

A `zrc` wrapper:

```ts
export async function zrcCall(method: 'get' | 'post', path: string, body?: unknown, config?: { connection?: string }) {
    const name = `${config?.connection ?? 'CRM'} ${method.toUpperCase()} ${path}`
    try {
        const response = method === 'get' ? await zrc.get(path, config) : await zrc.post(path, body, config)
        log.info(`${name} → ${response.status}`)
        return response
    } catch (error) {
        log.error(`${name} → failed: ${describeError(error)} | raw ${JSON.stringify(error)}`)
        throw error
    }
}
```

What the person pastes:

```text
2026-11-29T12:37:02.041Z CRM GET /crm/v8/settings/variables → 204
2026-11-29T12:37:03.063Z ERROR CRM POST /crm/v8/settings/fields → failed: 400 NOT_SUPPORTED Field creation not supported for the given module | raw {"error":{},"request":{},"response":{"status":400,"data":{"code":"NOT_SUPPORTED",…}}}
```

Check the log before the deploy: make a call reject in the `zrc` shape and see that the line carries both the parsed and the raw error.
