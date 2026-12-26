# zoho-studio

`zoho-studio` represents Zoho resources as local files, so Zoho work fits a normal engineering
workflow: git, scripts, review. These instructions are for an agent working in a zoho-studio
project. They describe what the CLI does and what it does not; options are in `--help`.

## The project

A project is a folder with `.zoho-studio/settings.json`. Commands find it by walking up from the
current folder, so they work from any subfolder; outside a project they stop and point at
`zoho-studio init`.

- `data/zoho-<service>/` — Zoho artifacts by service. `data/zoho-crm/` is what pulls downloaded, at
  fixed paths (`data/zoho-crm/functions`, `data/zoho-crm/modules`, …); a pull rewrites it: never
  edit files there by hand. Artifacts of another Zoho service the CLI does not pull go to
  `data/zoho-<service>/`, which no command touches.
- `data/.removed/<date-time>/` — what a pull found deleted in Zoho, moved here instead of erased.
  Out of git.
- `src/zoho-crm/functions/` — functions developed locally and deployed from here.
- `migrations/zoho-crm/` — migration files, run with `bun run migrate`.
- `src/zoho-crm/widgets/` — widget folders for local runs and e2e tests; the tests write their results to
  `logs/zoho-crm/widgets/`, out of git.
- `scripts/` — TypeScript scripts that use the `@zoho-studio/*` packages. Their CRM client reads
  only: any request that can change the organization fails with `CRM_WRITES_DISABLED` until the
  script calls `allowCrmWrites()`.
- `.zoho-studio/settings.json` — data center, scopes, presets, naming. No secrets: tokens and client
  secrets live in `~/.zoho-studio`, outside the project.
- `logs/zoho-studio-cli-<YYYY-MM-DD>.log` — structured JSON log, one file per day, kept for 14 days:
  the progress of pulls and presets, and the error of any command that failed. `level` 50 is an
  error, 40 a warning; `runId` is the same on every line of one run. Read the newest file from the
  end: `err` (and its `cause`) has the status and Zoho's `code` and `message`.
- `logs/pulls/<runId>.json` — one record per run (a pull, a whole preset, or a pull from the
  browser): for each pulled group its status, its errors, and which artifacts were added, changed
  and removed, by content; the newest 50 are kept. Read the newest file to answer "what did the
  last pull change". `status: "unfinished"` is a run still going or interrupted. Out of git.
- `findings/` — the project's findings: how Zoho really behaves where it differs from the docs
  (`findings/zoho/<service>/`), and where zoho-studio works unlike what is described
  (`findings/zoho-studio/`). No command reads or writes it; the `/zoho-studio:findings` skill of the plugin keeps it.
- `CLAUDE.md` — what an agent reads first in the project; `init` writes a short one — where to
  start, the layout, what to check in `data/zoho-crm/` and `findings/` before designing — and the
  team adds what the project's agents should know.

## Where to start

1. `zoho-studio z-crm:status` — confirms the project is logged in and shows the organization and
   whether it is a sandbox. If it says "This project is not authorized yet", the person has to run
   `zoho-studio login`.
2. Look at what is already pulled in `data/`. To refresh everything: `zoho-studio preset pull-crm`.
3. Read `zoho-studio instructions <command>` before using a command for the first time.

## Guides

Some groups carry more than their commands — read them before that kind of work:

- `zoho-studio instructions z-crm` — what is pulled, how to read `data/zoho-crm/` and what refers to
  what (rules, actions, webhooks, functions, client scripts, blueprints).
- `zoho-studio instructions z-crm:functions` — the files of a function, declarations and categories,
  how Zoho treats the code, reading a run.
- `zoho-studio instructions z-crm:migrations` — writing a migration: format, field types, checks,
  running it, the journal.
- `zoho-studio instructions z-crm:widgets` — testing a widget: scenarios, mocks, Playwright tests;
  the mock keys and SDK answer shapes are in `z-crm:widgets:serve`.
- `zoho-studio instructions docs:api` — looking up a Zoho API operation (CRM, Desk, WorkDrive,
  Books, Inventory) in the installed OpenAPI specs: its scopes, body and error codes.

## Reading the result

Rely on the exit code: `0` — success, non-zero — failure. A pull that wrote most items but failed
some still writes what it could, lists the failures in its summary, and exits with `1`. Messages go
to the terminal; the stack traces go to the log.

## What writes to Zoho

Most commands only read from Zoho or work offline. These change the organization:

- `z-crm:functions:deploy` — creates or updates a function; it goes live at once.
- `z-crm:functions:run` — executes a function for real: records, emails, webhooks it touches.
- `bun run migrate` (a project script, not a CLI command) — creates modules and fields; cannot be
  undone.

Each of them asks for confirmation. Do not pass `--yes`/`--force` unless the person agreed to that
specific run, and prefer a sandbox organization.

## What the CLI does not do

Do not invent commands for these; there are none:

- Deploy anything other than Deluge functions: no push of modules, fields, layouts, workflow rules,
  blueprints, webhooks, client scripts, static resources, or widgets.
- Change or delete existing modules and fields (migrations only create).
- Read or write CRM records (data); only metadata and code.
- Manage credential profiles beyond `login` (no list or remove).
- Cover Zoho products other than CRM.
- Run widgets inside real Zoho, or build and serve widget code — the widget must already run at its
  own address.

For these, work in the Zoho UI, or write a project script on the packages — the `scripts` skill of
the zoho-studio plugin — and say so to the person.
