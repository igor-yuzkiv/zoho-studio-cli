# Zoho Studio project

This folder is a zoho-studio project: Zoho CRM represented as local files and changed through the `zoho-studio` CLI. Before working here, use the `/zoho-studio:basics` skill of the zoho-studio Claude Code plugin; before running a command for the first time, read `zoho-studio instructions <command>`.

## Layout

- `data/zoho-<service>/` — Zoho artifacts by service. `data/zoho-crm/` is written by pulls: never edit it by hand. Artifacts of another Zoho service that the CLI does not pull go to `data/zoho-<service>/`, such as `data/zoho-workdrive/`.
- `src/zoho-crm/functions/` — functions developed locally and deployed from here.
- `migrations/zoho-crm/` — migrations of modules and fields, run with `bun run migrate`.
- `widgets/zoho-crm/` — widgets with their tests for the local emulator.
- `scripts/` — scripts on the `@zoho-studio/*` packages; they only read from Zoho until they call `allowCrmWrites()`.
- `.zoho-studio/` — project settings; no secrets.
- `logs/` — the CLI's log.
- `findings/` — what the project learned that the sources do not say, about Zoho and about zoho-studio; kept with the `/zoho-studio:findings` skill of the plugin.

Details of each folder: `zoho-studio instructions`. The rest of the project is the team's to organize.

## Before you design

What the organization already has is pulled into `data/zoho-crm/`, and what the project learned is in `findings/`. Check both before designing a change, not after Zoho refuses it.

- Read `findings/` before designing: it holds what this project already learned about Zoho and zoho-studio.
- Before creating a field, look for an existing one in `data/zoho-crm/modules/<Module>/fields/` by API name (the file name) and by `field_label`, ignoring case. Zoho treats `WorkDrive_Folder_Id` and `WorkDrive_Folder_ID` as the same field and refuses the second one.
- Before choosing a module for a new field or a list of modules, read `data/zoho-crm/modules/<Module>/<Module>.metadata.json`. A module takes new fields when it has `editable: true`, `show_as_tab: true`, and a `status` other than `system_hidden`; system modules such as Attachments answer `NOT_SUPPORTED`.
- When Zoho behaves unlike the sources say, record it with the `/zoho-studio:findings` skill.

## About this project

<!-- For the team: the client, the organizations (production, sandbox), agreements and conventions an agent should know. -->
