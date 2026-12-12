# z-crm:widgets:serve

Starts the widget emulator on `127.0.0.1:4610` (`--port` to change). With `--widget <name>` (and
`--scenario`) it also opens a session and prints the address to open. A widget with `run` in its
`widget.json` is started at its first session and stopped with the emulator. Runs until Ctrl+C or
SIGTERM.

- **Writes to Zoho:** no — every SDK call is answered from the scenario. **Needs login:** no.

Playwright starts it through `webServer` in `playwright.config.ts`, so tests rarely need it run by
hand; to show a widget to the person, start it in the background. What the emulator covers and how
to run the tests is in `zoho-studio instructions z-crm:widgets`; the steps of testing a widget with
the person are the `crm-widget-testing` skill of the zoho-studio plugin.

## Scenarios and mocks

```ts
// src/zoho-crm/widgets/<name>/testing/mocks/saving.ts — answers, shared by scenarios and tests
import { defineWidgetMocks } from '@zoho-studio/zoho-crm/widget'

export default defineWidgetMocks({
    'API.searchRecord': { data: [] },
    'API.updateRecord': ({ APIData }) => ({
        data: [{ code: 'SUCCESS', details: { id: APIData.id }, message: 'record updated', status: 'success' }],
    }),
    'API.deleteRecord': { $reject: { code: 'NO_PERMISSION', message: 'permission denied' } },
})
```

```ts
// src/zoho-crm/widgets/<name>/testing/scenarios/saves.ts — a situation
import { defineWidgetScenario } from '@zoho-studio/zoho-crm/widget'

export default defineWidgetScenario({
    pageLoad: { Entity: 'Deals', EntityId: '1000000000001' },
    use: ['record', 'saving'],
    mocks: { 'API.getRecord': { data: [{ id: '1000000000001', Deal_Name: 'Acme renewal', Amount: 1200 }] } },
})
```

- Order, a later one replacing an earlier one of the same key: the scenario's `use` files in
  order, the scenario's `mocks`, the test's `use`, the test's `mocks`. A `use` name with no file
  fails the session with the path it looked for.

- `pageLoad` is sent as written, once, after the widget registers — give it what the widget reads
  (`Entity`, `EntityId`, `ButtonPosition`, …).
- `crmUrl` — the address of the CRM page the widget is opened in, `https://crm.zoho.com/crm/` when
  left out. `zrc` builds the address of a relative path such as `/crm/v8/org` from it; set
  `https://crm.zoho.eu/crm/` to play an EU organization.
- A mock value resolves the call; `{ $reject: value }` rejects it; a function receives the call's
  arguments and its return value is treated the same way, what it throws rejects. An `Error` is
  sent as `{ code: 'ZOHO_STUDIO_ERROR', message }`.
- Records: `id` as a string, fields by API name.
- Scenario and mocks files are imported again for every session: an edit applies without a restart.
  State a mocks file keeps in its own variables lives for one session — from `widgetPage.open` to
  the end of the test — and starts over in the next.
- A mock answers the way Zoho does, not the way the widget expects: take the answer from the spec,
  the SDK reference and the project's `findings/`. A mock written from the widget's expectations
  keeps the tests green on behavior Zoho does not have.
- Under the compiled `zoho-studio` these files can import only `defineWidgetScenario` and
  `defineWidgetMocks` from `@zoho-studio/zoho-crm/widget`: the executable does not load the
  project's `node_modules`.

## Mock keys

A key is the method's path without `ZOHO.CRM.`: `ZOHO.CRM.API.updateRecord` → `'API.updateRecord'`,
`ZOHO.CRM.UI.Popup.closeReload` → `'UI.Popup.closeReload'`. The SDK does not send that name: each
call arrives as a `postMessage` with `category` and `type`/`action`, and the emulator maps the pair
back to the key (built from the SDK 1.5 source). Two cases depend on the arguments:
`getRecord`, `getAllRecords` and `getRelatedRecords` all send `category: 'READ'` — with `RecordID`
and `RelatedList` it is `API.getRelatedRecords`, with `RecordID` alone `API.getRecord`, without it
`API.getAllRecords`; `upsertRecord` is told from `insertRecord` by `APIData.action: 'UPSERT'`. The
call log shows the key each call got.

## Methods → mock keys

The SDK 1.5 methods the emulator recognizes. A mock answers with the shape Zoho would send — see
Zoho's widget SDK reference for each method.

| Mock key | Called as |
|---|---|
| `API.getRecord` | `getRecord({ Entity, RecordID })` |
| `API.getAllRecords` | `getAllRecords({ Entity, sort_order?, per_page?, page? })` |
| `API.getRelatedRecords` | `getRelatedRecords({ Entity, RecordID, RelatedList, page?, per_page? })` (Zoho's docs also write `RelatedListAPIName`) |
| `API.insertRecord` | `insertRecord({ Entity, APIData, Trigger? })` |
| `API.updateRecord` | `updateRecord({ Entity, APIData: { id, ... }, Trigger? })` |
| `API.upsertRecord` | `upsertRecord({ Entity, APIData, duplicate_check_fields? })` |
| `API.deleteRecord` | `deleteRecord({ Entity, RecordID })` |
| `API.searchRecord` | `searchRecord({ Entity, Type: 'email' \| 'phone' \| 'criteria' \| 'word', Query })` |
| `API.coql` | `coql({ select_query })` |
| `API.addNotes` | `addNotes({ Entity, RecordID, Title, Content })` |
| `API.attachFile` | `attachFile({ Entity, RecordID, File: { Name, Content } })` |
| `API.getUser` / `API.getAllUsers` | `getUser({ ID })` / `getAllUsers({ Type })` |
| `API.getProfile` / `API.getAllProfiles` | `getProfile({ ID })` |
| `API.getOrgVariable` | `getOrgVariable(name)` |
| `META.getModules` | `getModules()` |
| `META.getFields` | `getFields({ Entity })` |
| `META.getLayouts` | `getLayouts({ Entity, Id? })` |
| `META.getRelatedList` | `getRelatedList({ Entity })` |
| `META.getCustomViews` | `getCustomViews({ Entity, Id? })` |
| `CONFIG.getCurrentUser` | `getCurrentUser()` |
| `CONFIG.getOrgInfo` | `getOrgInfo()` |
| `CONFIG.getUserPreference` | `getUserPreference()` |
| `UI.Resize` | `Resize({ height, width })` |
| `UI.Popup.close` / `UI.Popup.closeReload` | `Popup.close()` |
| `UI.Record.open` / `.edit` / `.create` / `.populate` | `Record.open({ Entity, RecordID })` |
| `UI.Widget.open` | `Widget.open({ Entity, Message })` |
| `HTTP.get` / `.post` / `.put` / `.patch` / `.delete` | `HTTP.get({ url, params?, headers? })` |
| `CONNECTION.invoke` | `CONNECTION.invoke(name, { url, method, param_type?, parameters?, headers? })` |
| `ZRC.get` / `.post` / `.put` / `.patch` / `.delete` / `.options` / `.head` | `zrc.get(path, config?)`, `zrc.post(path, body?, config?)`, …; `zrc.request({ method, url, … })` — the key follows the HTTP method |
| `CONNECTOR.invokeAPI` / `.authorize` | `CONNECTOR.invokeAPI(nameSpace, data)` |

The `args` a mock receives — and that `calls.json` shows — are what the SDK sends for the call,
which is close to but not always the same as what the widget passed: `getRecord` arrives as
`{ APIData: { Entity, RecordID } }`, `updateRecord` as `{ type, Entity, APIData }`, `searchRecord`
as `{ Entity, Type, Query, ... }`, `addNotes` as `{ Entity, RelatedID, APIData: { data: [{ Note_Title,
Note_Content }] } }`, `UI.Record.open` as `{ action, data: { Entity, RecordID } }`, `CONNECTION.invoke` as
`{ connectionName, data: { data: { url, method, param_type, parameters, headers } } }` with
`parameters` and `headers` as JSON strings, a `zrc` call as `{ url, options, requestConfig: { method,
headers, body, connection, params, … } }` with `url` already absolute. Check `calls.json` once and match on what is there.

## Answers Zoho wraps

A mock holds the body; the emulator wraps it the way Zoho does, so the widget's unwrapping is tested
too:

- `CONNECTION.invoke` resolves with `{ code: 'SUCCESS', details: { statusMessage: <mock> } }`. A
  string mock reaches `statusMessage` as a string, as a JSON body sometimes does in Zoho.
- A `zrc` call resolves with `{ status: 200, headers: {}, data: <mock> }`. To set the status or
  headers, mock `{ $response: { status, headers, data } }`. A CRM list that finds nothing answers
  `204` with an empty body, even where the spec lists only `200`:
  `'ZRC.get': { $response: { status: 204, headers: {}, data: null } }`.
- A `File` in a `zrc` body reaches the mock as `{}`: the call travels to the emulator as JSON.

## Rejections

A mock rejects with `{ $reject: value }` or by throwing; the widget gets `value` as it is. Give it
the shape Zoho rejects with, to test how the widget shows an error:

- An SDK method (`API.*`, `META.*`, …) rejects with `{ code, message, details }`.
- `zrc` rejects with `{ error, request, response }`, without `details`; the status is in
  `response.status` and Zoho's error in `response.data`:

```ts
'ZRC.post': { $reject: { error: {}, request: {}, response: { status: 400, data: { code: 'NOT_SUPPORTED', message: 'Field creation not supported for the given module', status: 'error' } } } },
```

## HTTP API

The harness page and the fixture use it; a request whose `Origin` is not the emulator's own is
refused with `403`. `GET /api/widgets`; `POST /api/sessions` `{ widget, scenario?, use?, mocks? }`;
`GET|DELETE /api/sessions/:id`; `GET /api/sessions/:id/calls` — the call log
`[{ at, method, args, ok, response | error }]`; `POST /api/sessions/:id/events` `{ name, data }`.
