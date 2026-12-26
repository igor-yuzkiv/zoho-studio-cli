# 0004. Every pull records what it changed as a JSON file in `logs/pulls/`

- **Status:** Superseded by [0006](0006-one-record-per-run-in-logs-pulls.md)
- **Date:** 2026-12-10

## Decision

Every pull — a `z-crm:*:pull` command or a pull started from `zoho-studio browser` — writes one change record to `logs/pulls/<id>.json` in the project. The CLI keeps the newest 50 records and deletes older ones.

- **The id** is the start time with `:` and `.` replaced by `-`, plus 8 random hex characters: `2026-12-10T10-00-00-000Z-1a2b3c4d`. Sorting ids by name sorts runs by time.
- **The record** is `{ id, source, command, groups, status, startedAt, finishedAt, changes }`. `source` is `cli` or `browser`, `status` is `done`, `partial` or `failed`, and `changes` holds one `{ group, label, added, changed, removed }` per pulled group. Each item is `{ name, path }`, where `path` is relative to `data/`.
- **The changes come from the files on disk.** Before and after the pull the CLI hashes the files of the pulled group (SHA-1 of the content). One matched file of the group is one artifact; for functions, client scripts and static resources every file directly in the artifact's folder belongs to it.
- **A pull that changed nothing** gets a record with empty lists. A failed pull gets a record too.

## Context

- The browser app's home screen shows what the last pull changed, whether the pull was started from the page or typed in a terminal, so the result must outlive the server process and be shared by both.
- The `crm-pull` skill writes a readable report into `changes/zoho-crm/`, but only when an agent runs the pull through it; the CLI cannot rely on those reports existing or on their wording.
- Projects hold thousands of pulled files, so only the files of the groups being pulled are read, and each file is streamed into its hash.
- `logs/` is already kept out of git and holds machine-written history, which is what these records are.

## Alternatives

- **Parse the `changes/zoho-crm/` reports.** Rejected: they are written by an agent in prose, only for some pulls.
- **Diff through git.** Rejected: `data/` may be uncommitted between pulls, and a project may not be a repository.
- **Ask every pull service to report its own changes.** Rejected: twelve services would each need the same bookkeeping, and the files on disk already are the truth.
- **One JSON-lines file.** Rejected: trimming it to the last runs means rewriting the whole file, and a single record cannot be read by id without scanning.
- **Keep the records in memory of the browser server.** Rejected: CLI pulls would be invisible, and a restart would lose the history.

## Consequences

- The web app and agents can answer "what did the last pull change" by reading the newest file; the browser server serves it at `GET /api/pulls/changes/latest`.
- A pull hashes its group's files twice, which costs a read of those files on every pull.
- The group definitions — folder and artifact pattern — live once, in `crmArtifactGroups` of `@zoho-studio/zoho-crm`, shared by the commands and the browser server. A new pull group must be added there to be tracked.
- The record format is a contract with the web app: a change to it is a change to `browser.types.ts` and to this decision.

## Limits

- A rename shows as one artifact removed and one added: artifacts are matched by path.
- When a group is narrowed by `--module` or `--type`, the whole group is still compared; another process that writes into the group during the pull would show up in the record.
- If the home screen needs changes across several pulls, or field-level differences inside an artifact, this format is not enough and the decision should be revisited.
