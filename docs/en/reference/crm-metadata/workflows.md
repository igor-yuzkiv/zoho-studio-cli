# `zoho-studio z-crm:workflows:pull`

Downloads every Zoho CRM workflow rule into a flat `data/zoho-crm/workflows/` folder — one JSON file per rule,
including the conditions and actions that the rule list alone does not carry.

```bash
zoho-studio z-crm:workflows:pull
zoho-studio z-crm:workflows:pull --id=1023338000000123456
```

```text
Pulling workflow rules |████████████████████| 77/77 | Send Welcome Email
Workflow rules found: 77
Workflow rules saved: 77
Workflow rules failed: 0
```

The command needs a project that has been through [`zoho-studio login`](../project/login.md), with
the `ZohoCRM.settings.workflow_rules.READ` scope granted. It does not depend on any other pull
command: the rules come from the API, and they are written to their own folder, so
[`z-crm:modules:pull`](modules.md) neither feeds it nor overwrites it.

Rules are fetched one at a time — a list request, then one request per rule for its full record —
with a short delay between them to stay clear of Zoho's API limits. An organization with a hundred
rules takes about a minute. The progress bar shows the rule currently being pulled.

## What lands on disk

```text
data/zoho-crm/workflows/
├── Big Deal Rule.json
├── Contacts.Server.Upsert.json
└── Send Welcome Email.json
```

Each file holds the full rule record as `GET /settings/automation/workflow_rules/{id}` returned it,
formatted with a four-space indent and a trailing newline. That record includes `conditions` — the
criteria, the instant actions, and the scheduled actions — which is what makes the snapshot worth
reading. The actions themselves appear as references (name, id, type); their own bodies live behind
separate endpoints and are not pulled.

The folder is always `data/zoho-crm/workflows/`; no setting moves it.

**The folder mirrors the current pull.** A file whose content did not change stays as it is, and a changed one is rewritten, so a local edit inside it is lost. A rule removed in Zoho moves to `data/.removed/<date-time>/` under its path — see [Pulling](../../guides/pulling.md).

Files are named after the rule. Only characters a path segment cannot contain are replaced; nothing
else about the name is changed. Rule names are not unique, so when two rules would claim the same
file name the second one carries its rule id as well — `Move Files.1000000000000012345.json`. Rules
are processed in a fixed order, so a full run always names them the same way. Which of two duplicates
gets the plain name can still change if the folder was built by `--module` runs and is then rebuilt
by a full one — both rules are kept either way, but the pair shows up as a rename.

## One module at a time

`--module` narrows the run to the rules of a single module:

```bash
zoho-studio z-crm:workflows:pull --module=Deals
```

This run owns only the files whose rule belongs to that module — each file records its own module,
so the owner is read back out of the file — and leaves every other rule where it is. A rule of that
module that Zoho no longer has moves to `data/.removed/`. A file that cannot be read as a rule is left alone rather than guessed about.

The value is a module API name. A value that is not a plain name is refused before anything is
moved, and a module Zoho does not know stops the command with Zoho's own message.

## One rule

`--id=<zoho_id>` pulls one workflow rule. The file that already holds it is rewritten under its name; a rule pulled for the first time gets a file named by the usual rule. The other files stay as they are, and nothing moves to `data/.removed/`. `--id` and `--module` cannot be combined: the command refuses before it sends a request. An id Zoho does not know ends the command with code 1 and a message, and no file changes.

## Failures

A rule whose full record cannot be fetched does not stop the run: it is listed in the summary with
a short error, its file from an earlier pull stays as it was, the remaining rules are still pulled, and the command exits with code 1.

```text
Workflow rules failed: 1
  - Big Deal Rule: The value provided to the param is Invalid (INVALID_MODULE)
```

Failing to fetch the rule *list* is fatal — there is nothing to write.

## Logs

The CLI writes structured JSON logs to [`logs.file`](../project/settings.md), one file per day, `logs/zoho-studio-cli-<YYYY-MM-DD>.log` by default. `z-crm:workflows:pull` records the start of the run, how many rules were found, the final counts,
and every failure with its stack trace. Individual successful rules are not logged — the progress
bar already shows them.
