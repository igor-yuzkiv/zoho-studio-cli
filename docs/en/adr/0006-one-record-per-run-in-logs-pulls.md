# 0006. Every run has one record in `logs/pulls/`, under the id its log lines carry

- **Status:** Accepted
- **Date:** 2026-12-26

## Decision

A run is one thing a person started: a `z-crm:*:pull` command, a preset with all its steps, or the groups checked on the page of `zoho-studio browser`. A run that pulls anything writes one record, `logs/pulls/<id>.json`. The CLI keeps the newest 50 and deletes older ones.

- **The id** is the start time with `:` and `.` replaced by `-`, plus 8 random hex characters. Every line the run writes to the project log carries the same id as `runId`.
- **The record** is `{ id, source, command, groups, status, startedAt, finishedAt, changes }`. `changes` holds one `{ group, label, status, errors, added, changed, removed }` per pull of the run, in order. An error is `{ name, message }`, where `name` is `null` when the whole group failed.
- **The record is saved after every group** with `status: "unfinished"`. When the run ends, the status becomes `done`, `partial` or `failed`. An interrupted run stays `unfinished`.
- **The changes come from the files on disk,** compared by content before and after each pull, as in [0004](0004-pull-change-records-in-logs-pulls.md).
- **`logs/pulls/` is out of git** in a new project, through `logs/.gitignore`.

## Context

- With a record per group, `preset pull-crm` wrote 13 records with the same name. The history was hard to read, and 50 records held fewer than four such runs.
- A record said that a pull failed, but not what failed; the reason had to be found in the project log, which had nothing in common with the record.
- [0004](0004-pull-change-records-in-logs-pulls.md) relied on `logs/` being out of git, but the template ignored only `*.log` and the widget results.

## Alternatives

- **Keep a record per group and join them on the page.** Rejected: the limit of 50 would still count groups, and an agent that reads the newest file would see one group of the preset.
- **Write the record once, at the end of the run.** Rejected: an interrupted preset would lose the groups it had already pulled.
- **Rewrite the old records into the new format.** Rejected: which of them belong to one run is not recorded, and the limit replaces them soon.

## Consequences

- `status` and `errors` of a group are absent in records written before this decision, so every reader treats them as optional.
- An agent or the page finds the log of a run by its id, and the record of a log line by its `runId`.
- The code that starts a run closes its record: the CLI program, the browser server, or `trackCliPullChanges` when a project script calls it outside a run.
- The record format is a contract with the web app and with agents that read the files.

## Limits

- A rename shows as one artifact removed and one added: artifacts are matched by path.
- When `--module` or `--type` narrows a pull, the whole group is still compared, so another process that writes into the group during the pull shows up in the record.
- A record cannot tell a run that was interrupted from one that is still going in another process.
