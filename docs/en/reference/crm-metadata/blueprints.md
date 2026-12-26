# `zoho-studio z-crm:blueprints:pull`

Downloads every Zoho CRM blueprint, active or inactive, into a flat `data/zoho-crm/blueprints/` folder. Each blueprint gets one JSON file with its states, the chart Zoho draws, and the full record of every transition: who may run it, its criteria, what has to be filled in during it, and the actions after it.

```bash
zoho-studio z-crm:blueprints:pull
zoho-studio z-crm:blueprints:pull --module=Deals
zoho-studio z-crm:blueprints:pull --id=1023338000007108015
```

```text
Pulling blueprints |████████████████████| 4/4 | test 2
Blueprints found: 4
Blueprints saved: 4
Blueprints failed: 0
```

The command needs a project that has been through [`zoho-studio login`](../project/login.md), with the `ZohoCRM.settings.transitions.READ` scope granted. `ZohoCRM.settings.ALL` does not cover it. Without it Zoho answers `OAUTH_SCOPE_MISMATCH` for the transitions, and every blueprint fails with a message that names the missing scope. The scope is in the default [settings](../project/settings.md). A project scaffolded before it was added needs the scope in `auth.scopes` and a new `zoho-studio login`.

Each blueprint takes up to three requests: the list, then the blueprint with its states and its transitions in brief, then the full records of those transitions. The transitions are requested 50 ids at a time. That batch request leaves the before criteria of a transition (`criteria`) and the conditions of its inputs (`during_inputs[].validation_filter.criteria`) empty; `--id` fetches them — see [One blueprint](#one-blueprint). A short delay separates blueprints to stay clear of Zoho's API limits.

## What lands on disk

```text
data/zoho-crm/blueprints/
├── Lead nurturing process.json
├── Task Process Management.json
└── Test.json
```

Each file holds the blueprint as `GET /settings/blueprints/{id}?include=state,transition` returned it, formatted with a four-space indent and a trailing newline. Two things differ from Zoho's answer. The brief entries in `transitions` are replaced with the full records from `GET /settings/blueprints/transitions`. And the states, transitions, connections and chart nodes are sorted by id, the inputs of a transition by `sequence`, because Zoho returns them in a different order on every request; without sorting, every pull would rewrite every file. The main parts are:

- `module`, `layout`, `field` — the picklist field of one layout whose values the blueprint moves through;
- `states` — the picklist values that take part;
- `chart_data` and `connections` — the positions of the states and the arrows between them, as drawn in Zoho;
- `transitions` — each with `owners`, `criteria`, `during_inputs` (fields, notes or checklists to fill in during the transition), `actions` run after it, and `trigger_type`.

The folder is always `data/zoho-crm/blueprints/`; no setting moves it.

**The folder mirrors the current pull.** A file whose content did not change stays as it is, and a changed one is rewritten, so a local edit inside it is lost. A blueprint removed in Zoho moves to `data/.removed/<date-time>/` under its path — see [Pulling](../../guides/pulling.md).

Files are named after the blueprint. Only characters a path segment cannot contain are replaced. When two blueprints would claim the same file name, the second one carries its id as well — `Test.1023338000007108015.json`.

## One module

`--module=<api_name>` pulls the blueprints of one module and leaves the files of the others alone. It takes the module's current API name, the one in `data/zoho-crm/modules/`. A blueprint of that module removed in Zoho still moves to `data/.removed/`.

Zoho may name a module in a blueprint by its legacy API name. A blueprint of `Deals`, for example, has `"module": { "api_name": "Potentials" }`, while `--module=Potentials` is rejected with `INVALID_MODULE`. That is why the command recognizes the files of a module by `module.id`, and why a script that reads these files should match the module by its id too.

## One blueprint

`--id=<zoho_id>` pulls one blueprint and fetches each of its transitions with its own request, `GET /settings/blueprints/transitions/{id}`. Only that request returns the before criteria of a transition and the conditions of its inputs; the full pull leaves them `null`. A blueprint with many transitions takes as many requests, with a short delay between them.

The file that already holds this blueprint is rewritten under its name; a blueprint pulled for the first time gets a file named by the usual rule. The other files of the folder stay as they are, and nothing moves to `data/.removed/`.

`--id` and `--module` cannot be combined: the command refuses before it sends a request. An id Zoho does not know ends the command with code 1 and a message, and no file changes.

The two modes write different files for the same blueprint: a later full pull sets the criteria back to `null`, and a later `--id` fills them in again. Either change shows in the pull's change record although nothing changed in Zoho.

## Failures

A blueprint that cannot be fetched does not stop the run. It is listed in the summary with a short error, its file from an earlier pull stays as it was, the remaining blueprints are still pulled, and the command exits with code 1.

```text
Blueprints failed: 1
  - Test: invalid oauth scope to access this URL (OAUTH_SCOPE_MISMATCH) — add "ZohoCRM.settings.transitions.READ" to auth.scopes in .zoho-studio/settings.json and run "zoho-studio login" again.
```

Failing to fetch the blueprint *list* is fatal — there is nothing to write.

## What is not pulled

The blueprint state of a single record, the process a record is in right now, is record data and is not pulled.

## Logs

The CLI writes structured JSON logs to [`logs.file`](../project/settings.md), one file per day, `logs/zoho-studio-cli-<YYYY-MM-DD>.log` by default. `z-crm:blueprints:pull` records the start of the run, how many blueprints were found, the final counts, and every failure with its stack trace.
