# 0002. Agent docs are built at setup from Zoho's specs on the machine, and the CLI only reads them

- **Status:** Accepted
- **Date:** 2026-12-05

## Decision

`bun run setup` installs Zoho's official OpenAPI specs into `~/.zoho-studio/references/` — a git clone or a downloaded zip per service — and builds from them one data file per service with every operation as a ready card. The commands `docs:api:search` and `docs:api:show` and the browser only read these files. The first services are CRM, Desk, WorkDrive, Books and Inventory. All the code of the feature lives in the `@zoho-studio/docs` package.

## Context

- An agent needs an exact fact about a Zoho API — a scope, a parameter, an error code — in one cheap call. Reading raw specs costs 5–90 KB and several steps per question; a card costs 0.6–8 KB.
- Only the CRM spec has a markdown index. The other services are raw JSON or YAML with different layouts, references between files and three ways of recording error codes.
- Most specs have no license, so redistributing them, or anything generated from them, is an open question. Installing them from the official source onto the user's machine does not raise it.
- The CLI is installed from a clone with `bun run setup` ([0001](0001-install-from-the-clone-with-setup.md)), so setup is the one step that already runs on every update.

## Alternatives

- **Generated markdown shipped in the plugin.** Rejected: the plugin grows by megabytes, updates come only with our release, and redistribution needs a license.
- **A separate repository with generated markdown kept current by CI.** Rejected: another repository and CI to maintain, and the same license question.
- **The agent reads raw specs with `jq` or `grep`.** Rejected: expensive per question, every service has to be learned anew, and an endpoint described by several operations is easy to half-find.
- **The command builds its index on first use.** Rejected: building is not runtime work; every command would carry parsing code and a first slow call.

## Consequences

- Updating the specs and the data is `bun run setup`; `--skip-docs` skips it without network.
- The data files carry a format version; a command that finds no data or an older format tells the person to run `bun run setup`.
- Adding a service means a source entry and a check that the builder reads its layout.
- Other kinds of agent docs fit next to it as `docs:<kind>:*` commands in the same package.

## Limits

Revisit when a service's specs cannot be read by the shared builder, when the specs get a license that allows shipping them, or when the CLI must work without a clone and `setup`.
