# Zoho Studio project

This folder is a zoho-studio project: Zoho CRM represented as local files and changed through the `zoho-studio` CLI. Before working here, use the `/zoho-studio:basics` skill of the zoho-studio Claude Code plugin; before running a command for the first time, read `zoho-studio instructions <command>`.

## Layout

- `data/zoho-<service>/` — Zoho artifacts by service. `data/zoho-crm/` is written by pulls: never edit it by hand. Artifacts of another Zoho service that the CLI does not pull go to `data/zoho-<service>/`, such as `data/zoho-workdrive/`.
- `src/zoho-crm/functions/` — functions developed locally and deployed from here.
- `migrations/zoho-crm/` — migrations of modules and fields, run with `bun run migrate`.
- `src/zoho-crm/widgets/` — widgets with their tests for the local emulator; test results go to `logs/zoho-crm/widgets/`.
- `scripts/` — scripts on the `@zoho-studio/*` packages; they only read from Zoho until they call `allowCrmWrites()`.
- `.zoho-studio/` — project settings; no secrets.
- `logs/` — the CLI's log by day, what each run pulled, and widget test results.
- `findings/` — what the project learned that the sources do not say, about Zoho and about zoho-studio; kept with the `/zoho-studio:findings` skill of the plugin.

Details of each folder: `zoho-studio instructions`. The rest of the project is the team's to organize.

## Before a change

- Read `findings/` first: it holds what this project already learned about Zoho and zoho-studio. When Zoho behaves unlike the sources say, record it with the `/zoho-studio:findings` skill.
- Before creating a field or a module, check what the organization already has: `zoho-studio instructions z-crm` says what to look for in `data/zoho-crm/`.

## About this project

<!-- For the team: the client, the organizations (production, sandbox), agreements and conventions an agent should know. -->
