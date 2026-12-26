# `zoho-studio z-crm:functions:pull`

Downloads every Zoho CRM function of the project into `data/zoho-crm/functions/` — one directory
per function, holding its metadata and its Deluge source.

```bash
zoho-studio z-crm:functions:pull
zoho-studio z-crm:functions:pull --id=1023338000000123456
```

```text
Pulling functions |████████████████████| 77/77 | wf_leads_generatePublicLink
Functions found: 77
Metadata saved: 77
Code downloaded: 76
Code failed: 1
  - Send Invoice (send_invoice): Request failed with status code 500
```

The command needs a project that has been through [`zoho-studio login`](../project/login.md).

## What lands on disk

Files are written under the project root — the folder holding `.zoho-studio/`, not the current
directory.

```text
data/zoho-crm/functions/
└── calculate_invoice_total/
    ├── Calculate Invoice Total.metadata.json
    └── Calculate Invoice Total.deluge
```

The directory is named after the function's API name, the files after its display name. Only
characters a path segment cannot contain are replaced; nothing else about the name is changed.

`*.metadata.json` holds the full function record exactly as the list endpoint returned it,
formatted with a four-space indent and a trailing newline. `*.deluge` holds the source verbatim —
it is never formatted, wrapped, or parsed.

**The folder mirrors the current pull.** A file whose content did not change stays as it is, and a changed one is rewritten, so a local edit inside it is lost. A function removed in Zoho moves to `data/.removed/<date-time>/` under its path — see [Pulling](../../guides/pulling.md).

The location is fixed: `data/zoho-crm/functions/` under the project root, created if it is not there. No
setting moves it — see [`zoho-studio init`](../project/init.md) for the project tree.

## One function

`--id=<zoho_id>` pulls one function: its metadata, taken from the list so it has the same shape as in a full pull, and its code. The files of the other functions stay as they are, and nothing moves to `data/.removed/`. An id Zoho does not know ends the command with code 1 and a message, and no file changes.

## Failures

A function whose code cannot be fetched does not stop the run: its metadata is still written, a code file from an earlier pull stays as it was, and the function is listed in the summary with a short error. The command then exits with code 1.

Failing to fetch the function list itself is fatal, since there would be nothing to write.

Requests for the code run one at a time with a short delay between them to stay clear of Zoho's
API limits, so a large project takes a while.

## Logs

The CLI writes structured JSON logs to [`logs.file`](../project/settings.md), one file per day, `logs/zoho-studio-cli-<YYYY-MM-DD>.log` by default, created on the first line written — a command that logs nothing leaves no file behind. `z-crm:functions:pull` records the start of the run, how many functions were found,
the final counts, and every failure with its stack trace. Individual successful functions are not
logged — the progress bar already shows them.

The terminal keeps the progress bar, the summary, and short error messages; the detail stays in the
log file. Tokens, cookies and request bodies are never logged.
