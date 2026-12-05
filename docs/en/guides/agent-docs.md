# Agent docs

Agent docs are documents about Zoho that zoho-studio keeps on your computer, so you and an AI agent look facts up in Zoho's own sources instead of searching the web or trusting memory. Today they hold the API descriptions of five Zoho services: which operation does a thing, what it takes, what it answers, and which OAuth scope it needs.

Українська версія: [ua](../../ua/guides/agent-docs.md)

## Why

An agent that writes a call to a Zoho API — from a widget, a Deluge function or a script — needs the exact path, the body, the scope for the connection, and the errors to handle. Zoho's web pages are large and often render only in a browser, so an agent spends many steps on them or answers from memory. Agent docs give the same facts in one or two short commands.

The facts come from the official OpenAPI specs Zoho publishes. A spec says what Zoho documents, not always how Zoho behaves: what Zoho really answers is recorded in the project's `findings/`.

## What is covered

| Service | Name in the commands |
|---|---|
| Zoho CRM | `crm` |
| Zoho Desk | `desk` |
| Zoho WorkDrive | `workdrive` |
| Zoho Books | `books` |
| Zoho Inventory | `inventory` |

Other services are not covered: some publish a spec zoho-studio does not install yet, some have none. [API specs](../reference/docs/api-docs.md) lists them with where their specs are.

## Install and update

Agent docs are installed by the same command as the CLI:

```bash
cd zoho-studio-cli
bun run setup
```

At its end setup downloads the specs into `~/.zoho-studio/references/` and builds from them the data the commands read. It needs the network, `git` and `unzip`, and takes about 5 seconds the first time:

```text
→ Installing the agent docs into /home/you/.zoho-studio/references
  crm: spec installed, docs built
  desk: spec installed, docs built
  …
```

Run `bun run setup` again to update them; a service whose spec did not change prints `spec current, docs current`. On a machine without the network, `bun run setup --skip-docs` installs the CLI alone.

## Find an operation

Two steps: find the operation, then read it.

```bash
zoho-studio docs:api:search create folder
```

```text
workdrive  Create_Folder  POST /api/v1/files  [WorkDrive.files.CREATE]  — Create Folder — Creates a new folder in the specified parent folder.
workdrive  Create_Team_Folder  POST /api/v1/teamfolders  [WorkDrive.teamfolders.CREATE]  — Create Team Folder — …
```

Every line shows the service, the operation id, the method and path, and the scopes in brackets. Use English words of Zoho's naming; `--service workdrive` narrows the search to one service.

```bash
zoho-studio docs:api:show Create_Folder
```

```text
# POST /api/v1/files
workdrive · Create_Folder
Scopes: WorkDrive.files.CREATE

Body (application/vnd.api+json):
  - data (object)
    - type (string, required) one of files — …
    - attributes (object)

Responses:
  200 Successfully created folder
  400 Bad Request
      R002 Folder with same name exists
  …
```

The card holds what a call needs: the scopes to give the connection, the parameters, the body, and the error codes the spec lists for each answer. For the CRM it ends with the path to Zoho's own markdown of the operation, with the full schemas. Both commands print JSON with `--json`, and work outside a project and without login.

## In the browser

[`zoho-studio browser`](browser.md) has a **Docs** tab with the same docs: pick a service, search, and read an operation's card on the page.

## With an AI agent

With the [Claude Code plugin](claude-code-plugin.md), you do not run these commands yourself: the `sources` and `crm-widget-develop` skills call them when an agent needs an API fact, and `/zoho-studio:setup` installs the agent docs. Ask the agent as usual — "create a folder in WorkDrive from the widget" — and it names the operation and the scopes it found.

## Check it works

```bash
zoho-studio docs:api:search folder --service workdrive
```

The command prints operations. "Agent docs for … are not built" means setup has not built them yet, or a newer zoho-studio changed their format: run `bun run setup`.

Every option is in the reference: [`docs:api:search`](../reference/docs/api-search.md), [`docs:api:show`](../reference/docs/api-show.md), [API specs](../reference/docs/api-docs.md).
