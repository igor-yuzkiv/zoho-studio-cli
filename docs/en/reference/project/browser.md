# `zoho-studio browser`

Opens the project in a local web app: the artifacts under `data/` are browsed in the page, and any
group of them can be pulled again from it. Run it inside a project folder.

```bash
zoho-studio browser               # free port, opens the default browser
zoho-studio browser --port 4321   # fixed port
zoho-studio browser --no-open     # start the server only
```

```text
Zoho Studio is running at http://127.0.0.1:41853/
Press Ctrl+C to stop.
```

The server listens on `127.0.0.1` only. It can run pulls with the project's stored tokens, so it
is never reachable from other machines, and it answers only its own page: a request from another
site open in the same browser, or one addressed to another host name, is refused. It keeps running until you stop it with Ctrl+C.

## The window

The sidebar on the left lists the project's groups under **Zoho CRM**, sorted into Data model, Automation, UI and Access, and the tool's own screens under **Studio**: Widgets Lab, API docs, Pull history and Logs. Groups that only make sense together are one item with sub-items: **Workflows** holds Rules and Actions, **Client scripts** holds Scripts and Static resources, and **API docs** holds one sub-item per service. Each item shows how many artifacts its group holds, or `not pulled` for a group that was never pulled. **Collapse** at the bottom leaves only the icons; hovering an icon shows its name and its sub-items. The page remembers a collapsed menu.

The header shows the organization type (`sandbox` or `production`), where you are, the search, and on the right: when the open group was pulled, the **Pull** menu (on every screen: first **Pull all CRM…**, then the groups of the open screen with their freshness), the last pull's state, the login state, and the theme switch. `Ctrl+K` (`⌘K` on macOS) or a click on the search opens a palette that finds artifacts by name in every group, API operations, and commands.

Every group screen is a list and the open artifact. `/` focuses the list filter; the arrow keys, Home and End move through the list; dragging the list's right edge changes its width, which the page remembers per screen. The address holds the open artifact and tab (`?path=…&tab=…`), so a reload or Back returns to them, and opening another artifact keeps the tab. The artifact's head shows its API name and name, each with a copy button; its `⋯` menu copies the absolute path, the path relative to `data/`, the name and the API name, and **Pull this artifact** runs the group's pull with `--id` for this artifact alone; the rest of the group stays as it is, and Pull history shows the command with `--id`. A field and a layout have the same action in their row on the module screen, with `--module` filled in; a workflow action passes its `--type`. The details on the right list its metadata and its file, and what it is linked to in the pulled data: a workflow rule lists its actions, an action lists the rules that use it, a function action names the function it runs, and a function lists the actions and rules that run it. Each link opens the linked artifact. When VS Code is available, the head's **Open in VS Code** button, or `E`, opens the artifact's file; the header's VS Code icon opens the whole project.

## Git

When the project folder is in a git repository, the header shows a button with the git state: the git icon, the commits to push and to pull (`↑2 ↓0`), and how many files are not committed — a check mark when there are none. A click, or `G`, opens a popover with the branch and its upstream and two tabs:

- **Changes** — the uncommitted files of the project, grouped like the sidebar and named as artifacts, with `M` modified, `A` added, `D` deleted, `R` renamed and `U` untracked. A function's code and metadata are one row. A row opens its artifact; a file outside the pulled groups is under **Other files** and opens in VS Code.
- **History** — the commits that touched the project folder, newest first, 30 at a time; a commit the upstream does not have yet is marked with an arrow.

The copy button copies the state and the list of files as text. Home has a **Git** block with the uncommitted files per group, and an artifact that differs from the last commit shows **uncommitted** in its head. The palette has **Git status**. The state is read again after every pull and when you come back to the browser tab. The page only reads git: it never commits, pushes or shows a diff. Without git, or outside a repository, the button is not shown.

## Pulling from the page

A pull started from the page runs the same code as the matching `z-crm:*:pull` command, with the same options and the same files written. Only one pull runs
at a time: the pulls share the project folders and the token store, so a second one is refused
until the first finishes. The page shows the progress and, at the end, the same summary the
command prints.

Pulling by module lives on the **Pull** tab of a module: a checklist of the groups whose pull takes `--module` — fields, layouts, workflow rules, workflow actions and blueprints — with fields and layouts checked by default, the commands that will run, and **Pull selected for <module>**, which pulls the checked groups in turn as one run.

**Pull all CRM…** in the header's Pull menu opens a checklist of every CRM group, grouped like the sidebar, with its count, freshness and a checkbox; all are checked. A note next to Modules says that its pull replaces fields and layouts. The button names how many groups are checked, and the checked groups are pulled one after another as one run; a group that fails does not stop the rest.

## What a pull changed

Every pull — started from the page or run as a `z-crm:*:pull` command — records which artifacts it added, changed and removed, so the page can show what the last pull changed. The record compares the group's files on disk before and after the pull; it does not read the reports in `changes/zoho-crm/`.

- **One artifact is one matched file** of its group: `<name>.metadata.json` of a module, one `.json` of a field, layout, workflow rule, blueprint and the rest.
- **A function, a client script and a static resource own their folder.** Such an artifact counts as changed when any file directly in its folder changed, so an edited `.deluge` or `.js` shows up even when its `.metadata.json` stayed the same.
- **Changed means different content.** The CLI hashes each file, so a file rewritten with the same content is not a change.
- **The whole group is compared,** also when `--module` or `--type` narrows the pull.

The records are JSON files in `logs/pulls/`, one per run, and the CLI keeps the newest 50. A run is one thing you started: a single pull, a preset with all its steps, or all the groups checked on the page. Its record lists every group it pulled with the group's changes, its status — `done`, `partial` or `failed` — and the errors of what could not be pulled. A group that changed nothing is listed with empty changes.

The record is saved after every group with `status: "unfinished"` and gets its final status when the run ends, so an interrupted preset keeps the groups it got through and stays `unfinished`. A run is `failed` when an error stopped it or every group failed, and `partial` when it went to the end without some items or groups. If the record cannot be written, the pull still finishes with its own result, without a record. The format is described in [ADR 0006](../../adr/0006-one-record-per-run-in-logs-pulls.md).

## Home

Home is where the page opens. Below the project's name, organization id, folder, artifact count, last pull and time zone, a large search field opens the same palette as `Ctrl+K`. The left column holds:

- **Recently opened** — the last six artifacts you picked on a group screen, kept in this browser;
- **Changed by the last pull** — the newest record from `logs/pulls/`, up to six changes, with a link to the rest in Pull history;
- **Data freshness** — one row per sidebar item, grouped like the sidebar, with the count and pull time of each group the row pulls. Home has no pull actions of its own: pulls start from the header.

The right column holds **Needs attention** — a group whose newest pull failed or finished with errors (with **Open log** and **Retry**), a group never pulled, and a group pulled more than 14 days ago — then shortcuts to Widgets Lab, API docs, VS Code and Pull history, and the five newest pulls.

## Pull history

**Pull history** lists the recorded runs, newest first, from the page and from the CLI alike, with a pull still running on top. A run shows each group it pulled: its status, its errors, and what it added, changed and removed. A run started from the page also has a **Log** tab with the lines it printed, until the server stops. **Show in Logs** opens the log on this run. A record made before runs were recorded as one shows its changes only.

## Logs

**Logs** shows the project log — the daily files of `logs.file` in the [settings](settings.md) — newest entry first, across the days. Older entries load as you scroll, and an entry opens to show the rest of its fields. Two lists narrow it: the level (**Errors only**, **Warnings and errors**, **Info and above**) and the command. The filters are in the address, so a link keeps them.

## Logging in from the page

The header shows whether the project has a refresh token stored, with a button that opens the
same login as [`zoho-studio login`](login.md). The dialog asks which credential profile to
log in with. The last entry of the profile list creates a new
profile from a name, a client id, and a client secret before the login starts.

Then the page shows the verification link and the code to enter, waits for the approval, and
stores the tokens in `~/.zoho-studio`, the same way the CLI does. The client secret goes to the
server once, when the profile is created, and is never sent back to the page. A pull that fails
because the project is not logged in offers the same button.

## Opening in VS Code and the file manager

The page's Open in VS Code and Reveal folder actions ask the server to start the program, since a
browser page cannot. Open in VS Code needs VS Code's `code` command on PATH: on macOS, run
"Shell Command: Install 'code' command in PATH" from VS Code's Command Palette; on Linux, install
VS Code with its `code` command line tool. Restart `zoho-studio browser` afterwards. Reveal folder
uses `open` on macOS and `xdg-open` on Linux. Only paths inside the project are opened.

## CRM widgets

**Widgets** under UI in **Zoho CRM** (`/crm/widgets`) shows what [`z-crm:widgets:pull`](../crm-widgets/pull.md) saved in `data/zoho-crm/widgets/`: the widgets of the organization, grouped by type, with **All**, **Organization** and **Extensions** chips over the list. Each row ends with where the widget runs: `zoho · v4` for a widget uploaded to Zoho with its package version, `external` for one served from its own address, and `extension` for one an extension brought (`extension · zoho` when Zoho hosts it). A widget opens on its **JSON** tab; Details shows its source, type, hosting and version, whether it works on mobile, when it was created, when the group was pulled, and its file. A widget hosted by Zoho has **Download build** in its header: the server asks Zoho for the widget's package (`GET /crm/v7/settings/widgets/{id}/actions/download`, undocumented) with the project's token, and the browser saves it as `<file name>.zip` — the built `app/` folder, as it was uploaded. Nothing is written to the project. When Zoho refuses, the page shows Zoho's message instead. An external widget has no package and no button. **Pull** on the screen runs the same pull. These widgets are not linked to the ones in Widgets Lab.

## Widgets Lab

The **Widgets Lab** screen (`/widgets-lab`) lists the widgets in `src/zoho-crm/widgets/` on the same list and detail template as the group screens, with the tabs Emulator, Scenarios and Manifest. Until a widget is opened, the stage says so. Pick a scenario, and **Open** shows the
widget the way [`z-crm:widgets:serve`](../crm-widgets/serve.md) runs it; the panel beside it
lists every SDK call with its arguments and answer as the widget makes it, and sends events to it; **Clear** empties that list. The head opens the widget's folder in VS Code or the file manager.

The widget runs on a second port, picked when the first widget is opened, so its code cannot call
this server's API.

## API docs

The **API docs** screen shows the [agent docs](../../guides/agent-docs.md) that `bun run setup` built. The services are sub-items of **API docs** in the sidebar, each with how many operations it holds; a service whose docs are not built is not listed. The list groups operations by resource, the first segment of their path, and the first one opens on its own. Without a search the list holds every operation of the service; a search finds operations holding every word, across all services, the same way as [`docs:api:search`](../docs/api-search.md), up to 200 of them. Picking an operation shows its card, as [`docs:api:show`](../docs/api-show.md) prints it: scopes, parameters, the body, and the answers with their error codes. The head shows the operation id with a copy button. The address holds the search and the open operation (`?q=…&op=…`), so the palette can open an operation directly and a reload keeps it; for the CRM the card ends with the path to Zoho's markdown of the operation. The screen only reads the built docs: they are updated by `bun run setup`, not from the page.

## Running from source

The executable from `bun run compile` carries the page inside it, so `zoho-studio browser` works
wherever the file is copied. When the CLI runs from source, the page is served from `dist/web`
instead, so build it first:

```bash
bun run build:web
bun run dev -- browser
```

While working on the page itself, run the server with a fixed port and the Vite dev server next to
it; Vite forwards `/api` to the server:

```bash
bun run dev -- browser --port 4321 --no-open   # inside a project folder
bun run dev:web                                # in this repository
```

### E2E tests

`bun run test:e2e` builds the page and runs the Playwright tests in `tests/e2e/` against a server on port 4799 (`E2E_PORT` changes it). The server opens a throwaway project with fictional data and a throwaway credentials home, so the tests never reach Zoho: there are no tokens, and a pull fails before any request is sent. Screenshots, traces, and the HTML report go to `temp/e2e/`, which git ignores. The tests are not part of `bun run check`, because they need a browser that `bun install` does not download; install it once:

```bash
bunx playwright install chromium
bun run test:e2e
```

## HTTP API

The page talks to the server over JSON; a `POST` must send `Content-Type: application/json`. Paths are relative to the project's `data/`; a path that
would leave `data/` is refused.

| Method and path | Returns |
|---|---|
| `GET /api/project` | project name and paths, the stored organization, whether a refresh token is stored, whether the `code` command is on PATH (`editorAvailable`) |
| `GET /api/groups` | every artifact group with its pull command, options, folder, artifact count and newest file time |
| `GET /api/artifacts` | every artifact of every group by its file — group, name, path — for the search |
| `GET /api/git` | the git state of the project: branch, upstream, ahead and behind, uncommitted files; `{ available: false }` outside a repository |
| `GET /api/git/log?skip=&limit=` | commits that touched the project folder, newest first, up to 100 per page, each with whether it was pushed |
| `GET /api/tree?path=&depth=` | the files and folders below a path |
| `GET /api/file?path=` | one file as it is on disk, always as plain text |
| `GET /api/json?path=` | every JSON file below a path, parsed, keyed by its path |
| `GET /api/pulls` | the recent pulls, newest first |
| `POST /api/pulls` | starts a run that pulls the groups one after another: `{ "area": "crm", "groups": ["fields", "layouts"], "options": { "module": "Leads" } }`; `409` while another one runs |
| `GET /api/pulls/changes` | the recorded pull changes, newest first, up to 50 |
| `GET /api/pulls/changes?run=<id>` | one change record by the id of its run; `404` when there is none |
| `GET /api/pulls/changes/latest` | the newest change record, or `null` before the first pull |
| `GET /api/logs?before=&limit=&level=&command=&run=` | the project log, newest first, a page at a time; `nextCursor` reads the older page, `level` is the lowest level to show, `run` the id of a run |
| `GET /api/login` | the state of the login started from the page |
| `GET /api/profiles` | the stored credential profiles, name and client id only |
| `POST /api/profiles` | creates a profile: `{ "name": "acme", "clientId": "…", "clientSecret": "…" }`; `409` when the name is taken |
| `POST /api/login` | starts a login: `{ "profile": "acme" }`; `409` while one waits for approval |
| `GET /api/events` | a server-sent event stream with every change to a pull or the login |
| `GET /api/widgets` | the widgets in `src/zoho-crm/widgets/`: name, url, location, default scenario, scenarios |
| `POST /api/widgets/sessions` | opens a widget on the emulator: `{ "widget": "deal-card", "scenario": "saves" }` → `{ id, url, origin, scenario }` |
| `GET /api/widgets/crm/build?path=zoho-crm/widgets/<file>.json` | the package of a pulled CRM widget hosted by Zoho, as `application/zip` with `Content-Disposition: attachment`; Zoho's refusal as `{ error }` with status 502 |
| `GET /api/docs/api/services` | every service of the agent docs: name, title, whether its docs are built, operation count |
| `GET /api/docs/api/operations?service=&q=` | every operation of a service, or with `q` the operations holding every word (across all services when `service` is left out), up to 200; `400` for an unknown service |
| `GET /api/docs/api/operation?service=&id=` | the card of one operation; `404` when there is none |
| `POST /api/open` | opens a project path, relative to the project root (`""` is the project): `{ "target": "editor", "path": "data/…", "line": 12 }` runs `code`, `"target": "folder"` reveals it in the file manager; `204` when started, `400` for a path outside the project or a bad request, `404` when the path does not exist, `409` when `code` or the file manager tool is not on PATH |
