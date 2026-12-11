# Widgets (Zoho CRM JS SDK 1.5)

## The SDK trusts the parent named by `serviceOrigin`, not a Zoho domain

- **Observed:** 2026-11-24, reading `live.zwidgets.com/js-sdk/1.5/ZohoEmbededAppSDK.min.js`;
  confirmed with a widget run in the emulator under Playwright (ZS-83)
- **Spec says:** not documented; the widget docs say the SDK works only inside Zoho CRM
- **Actually:** the SDK reads `serviceOrigin` from its own page's query string and accepts
  messages only from `window.parent` with exactly that origin. There is no check for a Zoho
  domain. Its handshake: the SDK posts `{ type: 'SDK.EVENT', eventName: 'REGISTER' }` when
  `ZOHO.embeddedApp.init()` runs; the parent answers
  `{ type: 'FRAMEWORK.EVENT', eventName: 'SET_CONTEXT', data: { uniqueID, connectors, model } }`,
  which resolves `init()`; any other `FRAMEWORK.EVENT` (e.g. `PageLoad`) calls the `on()` listeners
  with its `data`
- **In our code:** the widget emulator opens the widget with `serviceOrigin` set to itself and plays
  that parent (`entities/widget/emulator`)

## The SDK reads `serviceOrigin` from everything after the first `?`, hash included

- **Observed:** 2026-11-24, a Vite widget with a hash router run in the emulator: SDK 1.5 threw
  "Parentwindow reference not found" on every `ZOHO.CRM.*` call (ZS-83)
- **Spec says:** not documented
- **Actually:** the SDK splits `window.location.href` after the first `?` on `&`, with no regard to
  `#`. In `http://host/app/?serviceOrigin=X#/routes/shifts` the value becomes `X#/routes/shifts`, no
  parent matches it, `SET_CONTEXT` is ignored and the parent reference stays unset
- **Assumed:** Zoho CRM appends its parameters to the end of the widget URL, after any hash, which
  is why hash-router widgets work there
- **In our code:** `widgetUrlWithServiceOrigin` appends `serviceOrigin` at the very end of the
  address, with `?` or `&` depending on whether the address already has a `?`

## `ZOHO.CRM.*` calls arrive as one message type with a category

- **Observed:** 2026-11-24, SDK 1.5 source, checked with the emulator (ZS-83)
- **Spec says:** not documented
- **Actually:** every method posts `{ type: 'SDK.EVENT', eventName: 'CRM_EVENT', promiseid, data }`
  where `data.category` is `READ`, `CREATE`, `UPDATE`, `DELETE`, `SEARCH`, `QUERY`, `META`, `USER`,
  `CONFIG`, `UI`, `CONNECTOR` (also `HTTP.*`, as `nameSpace: 'wget.<verb>'`), `CRM_CONNECTION`,
  `FUNCTIONS_EXECUTE`, `ZRC_REQUEST`, … with method-specific fields. `getRecord`, `getAllRecords`
  and `getRelatedRecords` all send `READ` with only `APIData`, told apart by `RecordID` and
  `RelatedListAPIName`. The parent answers
  `{ type: 'FRAMEWORK.EVENT', eventName: 'EVENT_RESPONSE' | 'EVENT_RESPONSE_FAILURE', promiseid, data }`,
  and the SDK resolves or rejects the method's promise with `data` unchanged
- **In our code:** `resolveWidgetSdkCall` maps a message to a method name; mocks answer with the
  value the widget receives

## Listeners registered after `init()` never fire

- **Observed:** 2026-11-24, SDK 1.5 source
- **Spec says:** the docs advise calling `on()` before `init()`
- **Actually:** `init()` attaches the listeners collected so far, once; `on()` afterwards only
  stores a handler that is never attached
- **In our code:** the emulator sends `PageLoad` right after `SET_CONTEXT`; the widget skill states
  the rule

## A widget is served from `*.zappsusercontent.<dc>`; the API domain follows the data center

- **Observed:** 2026-11-28, EU sandbox org, the first deploy of a widget packed with `zet` (ZO-TL-2)
- **Spec says:** not documented; the widget docs give API examples on `www.zohoapis.com`
- **Actually:** Zoho CRM opens the widget from `https://<uuid>.zappsusercontent.<dc>/…` (`.eu` for
  an EU org; client script files of the same org are served from `*.zappsusercontent.eu` as well).
  A widget that called `https://www.zohoapis.com` through a connection in that org got
  `invalid oauth token`; with the domain taken from its own host (`zappsusercontent.eu` →
  `www.zohoapis.eu`) the same call worked
- **Assumed:** the suffix after `zappsusercontent.` is the data center's domain for every data
  center (`com`, `eu`, `in`, `com.au`, …)
- **In our code:** nothing yet; ZO-23 lets a scenario serve the widget from such a host

## `CONNECTION.invoke` wraps the service's answer in `details.statusMessage`

- **Observed:** 2026-11-28, EU sandbox org, a widget calling WorkDrive and CRM through
  connections (ZO-TL-2)
- **Spec says:** the SDK docs show `ZOHO.CRM.CONNECTION.invoke(name, data)` resolving with the
  answer, without its shape
- **Actually:** the promise resolves with `{ code, details: { statusMessage } }`, where
  `statusMessage` holds the external service's body. A widget that read the body at the top level
  found nothing; unwrapping `details.statusMessage` worked
- **Assumed:** whether `statusMessage` is a JSON string or a parsed object (the widget accepted
  both and nobody recorded which came), the value of `code` (`SUCCESS` assumed), and the shape when
  the service answers with an error status
- **In our code:** the emulator wraps a mock of `CONNECTION.invoke` the same way (ZO-23)

## `zrc` with a relative `/crm/` path calls the CRM as the user, without a connection

- **Observed:** 2026-11-28, EU sandbox org: creating a variable failed through the CRM connection
  (`invalid oauth scope`) and worked with `zrc.request({ path: '/crm/v8/settings/variables', … })`
  without `connection` (ZO-TL-2)
- **Spec says:** the SDK docs do not describe `zrc`; its JSDoc (`lib/ZohoCrmHelper.js` at tag
  `1.5`, `@callback zrc.*`) does not say how a relative path is authorized
- **Actually:** a relative path starting with `/crm/` goes to the CRM page's own origin with the
  signed-in user's credentials, so it needs no connection and no scope in one; the user's own
  permissions apply
- **Assumed:** from the `zrc` code the CRM serves to client scripts (`ZRC-1.0` static resource):
  `/crm/` paths below `v7` are refused, and a request with `connection` goes through
  `/crm/v9/__tunnel` with the target in `x-zohocrm-tunnel-url`. The widget SDK is assumed to
  behave the same
- **In our code:** the emulator answers `zrc` calls from the mock keys `ZRC.<method>` (ZO-23)

## A `File` sent through `zrc` fails with `net::ERR_ACCESS_DENIED`

- **Observed:** 2026-11-28, EU sandbox org, uploading a file chosen in an `<input type="file">`
  through `zrc` with a connection (ZO-TL-2)
- **Spec says:** not documented
- **Actually:** the request failed in the browser with `net::ERR_ACCESS_DENIED` on `…/__tunnel`.
  Reading the file into memory first (`await file.arrayBuffer()`, sent as a `Blob`) made the
  upload work
- **Assumed:** `zrc` hands the body to the CRM page, which cannot read a `File` backed by the
  widget frame's file picker
- **In our code:** nothing yet

## SDK 1.5 reads organization variables but cannot write them

- **Observed:** 2026-11-28, reading `lib/ZohoCrmHelper.js` at tag `1.5`; a widget that had to
  create a variable (ZO-TL-2)
- **Spec says:** the SDK docs do not list `getOrgVariable` at all
- **Actually:** the SDK has `ZOHO.CRM.API.getOrgVariable(nameSpace)` (`ZohoCrmHelper.js:5005`) and
  no method that creates or updates a variable. Writing goes through the REST API
  (`POST /crm/v8/settings/variables`), e.g. with `zrc` and a relative path
- **In our code:** nothing yet

## A `zrc` call asks the CRM page for its address first

- **Observed:** 2026-11-29, reading `lib/ZohoCrmHelper.js` at tag `1.5` (ZO-23)
- **Spec says:** not documented
- **Actually:** before a `zrc` request the SDK sends `{ category: 'GET_PARENT_URL' }` and resolves
  a relative path against the origin of the address it gets back (`ZohoCrmHelper.js:5990`). The
  request itself goes as `{ category: 'ZRC_REQUEST', url, options, requestConfig }`, with `url`
  absolute, and resolves with `{ status, headers, data }` (`ZrcResponse`)
- **In our code:** the emulator answers `GET_PARENT_URL` with the scenario's `crmUrl` or
  `https://crm.zoho.com/crm/`

## `zrc` rejects with `{ error, request, response }`, not with `details`

- **Observed:** 2026-11-29, EU sandbox org, a failing `POST /crm/v8/settings/fields` through `zrc`
  in a test of a WorkDrive widget
- **Spec says:** the SDK docs describe an error as `{ name, message, status, details }`
- **Actually:** the promise rejected with an object without `details`; `JSON.stringify` of it gave
  `{"error":{},"request":{},"response":{}}`, so the widget showed "Unknown error". Reading the
  status from `response.status` and Zoho's error from `response.data` (falling back to `data`)
  showed the real answer — `400 NOT_SUPPORTED`
- **Assumed:** the same shape for every `zrc` method and for a request through a connection;
  `error`, `request` and `response` hold more than `JSON.stringify` showed (non-enumerable
  properties)
- **In our code:** nothing yet; the emulator rejects with exactly what a mock gives in `$reject`
