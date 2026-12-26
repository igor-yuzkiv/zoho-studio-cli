# `zoho-studio z-crm:client-scripts:pull`

Downloads every Zoho CRM client script of the project into `data/zoho-crm/client-scripts/` — one
directory per script, holding its metadata and its JavaScript source.

```bash
zoho-studio z-crm:client-scripts:pull
zoho-studio z-crm:client-scripts:pull --id=1023338000000123456
```

```text
Pulling client script pages |████████████████████| 39/39 | _no-module/commands
Pages found: 39
Scripts found: 61
Source downloaded: 60
Failed: 1
  - Deals/module_edit.Standard/Validate Amount (1000000000002968001): Request failed with status code 404
```

The command needs a project that has been through [`zoho-studio login`](../project/login.md). It
reads with the `ZohoCRM.settings.client_scripts.READ` scope, which is in the default scopes.

## What lands on disk

Files are written under the project root — the folder holding `.zoho-studio/`, not the current
directory.

```text
data/zoho-crm/client-scripts/
├── Deals/
│   ├── module_create.Retail/
│   │   ├── page.metadata.json
│   │   ├── Filter Contacts By Layout.1000000000000521219/
│   │   │   ├── Filter Contacts By Layout.metadata.json
│   │   │   └── Filter Contacts By Layout.js
│   │   └── Set Default Owner.1000000000001000061/
│   │       └── …
│   └── module_view_canvas.Standard.Retail Overview/
│       └── …
└── _no-module/
    └── commands/
        └── …
```

Client scripts in Zoho belong to a page: a module screen (`module_create`, `module_edit`,
`module_clone`, `module_detail`, `module_view_canvas`) of one layout, or the `commands` page that
belongs to no module. The tree follows that:

- **Module directory** — the module's display label, as the CRM UI shows it; a page without a
  module goes to `_no-module/`.
- **Page directory** — the page definition, then the layout API name and the canvas name when the
  page has them. Should two pages of a module arrive at the same name, the later one by id gets
  its id appended. `page.metadata.json` holds the page record exactly as Zoho returned it.
- **Script directory** — the script name and its id. The id is always there, because Zoho allows
  two scripts of the same name on one page.

`*.metadata.json` holds the full script record exactly as the list endpoint returned it — event,
state, precedence, authors and dates — formatted with a four-space indent and a trailing newline.
`*.js` holds the source as its author wrote it, never formatted or parsed. Only characters a path
segment cannot contain are replaced in names.

The source is read from the script's hosting url, the file the CRM web UI loads, and not from the
settings `/code` endpoint, which answers a transpiled form of the script. The hosting url lies
outside Zoho CRM and is requested without the OAuth token, the way the web UI requests it.

Zoho exposes no earlier revisions of a script, so the pull holds the current version only. Commit
the pulled tree to keep a history.

**The folder mirrors the current pull.** A file whose content did not change stays as it is, and a changed one is rewritten, so a local edit inside it is lost. A script removed in Zoho moves to `data/.removed/<date-time>/` under its path — see [Pulling](../../guides/pulling.md).

## One script

`--id=<zoho_id>` pulls one client script, its metadata and source. Zoho lists scripts only per page and the folder is named after the page, so the command walks the pages, with a short delay between them, until it finds the one that holds the script. Only that script's files are written; the other files stay as they are, and nothing moves to `data/.removed/`. An id no page holds ends the command with code 1 and a message, and no file changes.

## Failures

A page whose scripts cannot be listed, or a script whose source cannot be fetched, does not stop the
run: what could be written is written, the files of that page or script from an earlier pull stay as they were, and the failure is listed in the summary with a short error. The command exits with code 1.

Failing to fetch the page list itself is fatal, since there would be nothing to write.

Pages are requested one at a time with a short delay between them to stay clear of Zoho's API
limits.

## Logs

The CLI writes structured JSON logs to [`logs.file`](../project/settings.md), one file per day, `logs/zoho-studio-cli-<YYYY-MM-DD>.log` by default. `z-crm:client-scripts:pull` records the start of the run, how many pages were found, the
final counts, and every failure with its stack trace. Tokens, cookies and request bodies are never logged.
