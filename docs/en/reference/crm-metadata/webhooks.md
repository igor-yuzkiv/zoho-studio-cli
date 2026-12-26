# `zoho-studio z-crm:webhooks:pull`

Downloads every Zoho CRM webhook into a flat `data/zoho-crm/webhooks/` folder — one JSON file per webhook,
including the request body, headers, URL parameters, and authentication that the webhook list alone
does not carry.

```bash
zoho-studio z-crm:webhooks:pull
zoho-studio z-crm:webhooks:pull --id=1023338000000123456
```

```text
Pulling webhooks |████████████████████| 30/30 | SRV.Programs.Delete
Webhooks found: 30
Webhooks saved: 30
Webhooks failed: 0
```

The command needs a project that has been through [`zoho-studio login`](../project/login.md), with
the `ZohoCRM.settings.automation_actions.READ` scope granted. Without it Zoho answers
`OAUTH_SCOPE_MISMATCH`; the scope is in the default [settings](../project/settings.md), so a project
scaffolded before it was added has to be re-authorized.

Webhooks are the actions a [workflow rule](workflows.md) invokes. That command
records them only as references — name, id, type — so this one is what puts their actual contents on
disk. Neither command feeds the other: they call different endpoints and write to different folders.

Webhooks are fetched one at a time — a list request, then one request per webhook for its full
record — with a short delay between them to stay clear of Zoho's API limits. The progress bar shows
the webhook currently being pulled.

## What lands on disk

```text
data/zoho-crm/webhooks/
├── SRV.Programs.Delete.json
├── SRV.Shipping_Packages.Upsert.json
└── Notify Billing.json
```

Each file holds the full webhook record as `GET /settings/automation/webhooks/{id}` returned it,
formatted with a four-space indent and a trailing newline. That record includes `url`,
`http_method`, `body`, `headers`, `url_parameters`, and `authentication` — the parts that describe
what the webhook actually sends. Note that `authentication` names the connection Zoho uses; no
secret is part of the response.

The folder is always `data/zoho-crm/webhooks/`; no setting moves it.

**The folder mirrors the current pull.** A file whose content did not change stays as it is, and a changed one is rewritten, so a local edit inside it is lost. A webhook removed in Zoho moves to `data/.removed/<date-time>/` under its path — see [Pulling](../../guides/pulling.md).

Files are named after the webhook. Only characters a path segment cannot contain are replaced;
nothing else about the name is changed. When two webhooks would claim the same file name the second
one carries its id as well — `Notify Billing.6640142000024463018.json`. Webhooks are processed in a
fixed order — by module, then name, then id — so a run always names them the same way.

The command pulls the whole organization; there is no `--module` option.

## Which rules use a webhook

Not pulled. Zoho reports that separately, through
`settings/automation/webhooks/{id}/actions/associations`, and this command does not call it. The
reverse direction is available: a rule file from [`z-crm:workflows:pull`](workflows.md)
lists the webhooks it invokes.

## One webhook

`--id=<zoho_id>` pulls one webhook. The file that already holds it is rewritten under its name; a webhook pulled for the first time gets a file named by the usual rule. The other files stay as they are, and nothing moves to `data/.removed/`. An id Zoho does not know ends the command with code 1 and a message, and no file changes.

## Failures

A webhook whose full record cannot be fetched does not stop the run: it is listed in the summary
with a short error, its file from an earlier pull stays as it was, the remaining webhooks are still pulled, and the command exits with code 1.

```text
Webhooks failed: 1
  - SRV.Programs.Delete: permission denied (OAUTH_SCOPE_MISMATCH)
```

Failing to fetch the webhook *list* is fatal — there is nothing to write.

## Logs

The CLI writes structured JSON logs to [`logs.file`](../project/settings.md), one file per day, `logs/zoho-studio-cli-<YYYY-MM-DD>.log` by default. `z-crm:webhooks:pull` records the start of the run, how many webhooks were found, the final
counts, and every failure with its stack trace. Individual successful webhooks are not logged — the
progress bar already shows them.
