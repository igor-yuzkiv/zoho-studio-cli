# API specs

zoho-studio installs the official OpenAPI specs of five Zoho services on your machine, so [`docs:api:search`](search.md) and [`docs:api:show`](show.md) answer from Zoho's own description of each API. This page lists what is installed, where it comes from, and what is known about the specs of the other services.

## Installing and updating

```bash
cd zoho-studio-cli          # the clone of zoho-studio
bun run api-specs           # every service
bun run api-specs --service workdrive
```

```text
Zoho API specs in /home/you/.zoho-studio/references
  crm: installed
  desk: installed
  workdrive: installed
  books: installed
  inventory: installed
```

The script is safe to run again. A second run updates what changed and prints `current` for the rest:

- **A git spec** is cloned once with the latest commit only, then updated with `git pull --ff-only`.
- **A zip spec** is downloaded on every run, about 1 MB for both archives. The script keeps the sha256 of the archive next to the unpacked files. A different archive replaces the files; the new archive is unpacked next to the old files first, so a failed unpack keeps the previous spec.
- **A folder in another state** — a folder that is not a git clone, or files the script did not unpack — is left as it is and reported as `left-alone`.
- **A failure** of one service does not stop the others; the script exits with code `1` when any failed.

The specs live in `~/.zoho-studio/references/`, or under `ZOHO_STUDIO_HOME` when it is set. The search index sits next to them in `.index/`. The plugin's `/zoho-studio:setup` runs the same script.

## Installed services

| Service | `--service` | Source | Folder |
|---|---|---|---|
| Zoho CRM | `crm` | github.com/zoho/crm-oas | `crm-oas` |
| Zoho Desk | `desk` | github.com/zoho/zohodesk-oas | `zohodesk-oas` |
| Zoho WorkDrive | `workdrive` | github.com/zoho/zohoworkdrive-oas | `zohoworkdrive-oas` |
| Zoho Books | `books` | https://www.zoho.com/books/api/v3/openapi-all.zip | `books-oas` |
| Zoho Inventory | `inventory` | https://www.zoho.com/inventory/api/v1/openapi-all.zip | `inventory-oas` |

## Services that are not installed

These services publish an official spec that zoho-studio does not install. For them, use Zoho's documentation of the service:

- **On GitHub** (`github.com/zoho/<repository>`): Analytics (`analytics-oas`), Mail (`zohomail-oas`), Vani (`vani-oas`), Show (`zohoshow-oas`), Lens (`zoholens-oas`), Assist (`zohoassist-oas`).
- **As a zip on the API pages:** Invoice (`zoho.com/invoice/api/v3/openapi-all.zip`), Billing (`zoho.com/billing/api/v1/openapi-all.zip`), Expense (`zoho.com/expense/api/v1/openapi-all.zip`), Cliq (`zoho.com/cliq/help/restapi/v3/openapi-all.zip`).
- **Writer** has a "Download Zoho Writer OpenAPI Document" button on its API pages, but no direct link to the file.

Bigin and Recruit have spec repositories on GitHub that are empty.

For Projects, People, Creator, Sign, Campaigns, SalesIQ, FSM, Catalyst and Sheet, no official spec was found, neither in Zoho's GitHub organization nor on the entry pages of their API documentation.

This state was checked on 2026-12-05.
