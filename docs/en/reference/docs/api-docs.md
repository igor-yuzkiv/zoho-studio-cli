# API specs

zoho-studio installs the official OpenAPI specs of five Zoho services on your machine and builds agent docs from them, so [`docs:api:search`](api-search.md) and [`docs:api:show`](api-show.md) answer from Zoho's own description of each API. This page lists what is installed, where it comes from, and what is known about the specs of the other services.

## Installing and updating

`bun run setup` in the clone of zoho-studio installs the specs and builds the agent docs from them, after it installs the CLI. Run it again to update them; `--skip-docs` leaves them as they are, for a machine without the network.

```text
→ Installing the agent docs into /home/you/.zoho-studio/references
  crm: spec installed, docs built
  desk: spec installed, docs built
  workdrive: spec installed, docs built
  books: spec installed, docs built
  inventory: spec installed, docs built
```

For all five services the step takes about 5 seconds the first time and about 2 seconds when nothing changed; a second run prints `spec current, docs current`.

- **A git spec** is cloned once with the latest commit only, then updated with `git pull --ff-only`.
- **A zip spec** is downloaded on every run, about 1 MB for both archives. The sha256 of the archive is kept next to the unpacked files. A different archive replaces the files; the new archive is unpacked next to the old files first, so a failed unpack keeps the previous spec.
- **The agent docs** of a service are built again only when its spec files changed or the docs were built by another version of their format. They hold every operation ready to print, about 6.5 MB for the five services, so [`docs:api:search`](api-search.md) and [`docs:api:show`](api-show.md) only read them.
- **A folder in another state** — a folder that is not a git clone, a clone of another repository than the source in the table below, or files setup did not unpack — is left as it is, reported as `spec left-alone`, and gets no docs.
- **A spec with no operations** — say, Zoho renamed the version folder — fails the build, and the previous docs of the service stay.
- **A failure** of one service does not stop the others or the installation of the CLI. Setup names the services whose docs are not up to date and exits with code `1`.

The specs live in `~/.zoho-studio/references/`, or under `ZOHO_STUDIO_HOME` when it is set; the built docs sit next to them in `.docs/api/`. The step needs `git` and `unzip`. The plugin's `/zoho-studio:setup` runs `bun run setup`.

## Installed services

| Service | `--service` of the commands | Source | Folder |
|---|---|---|---|
| Zoho CRM | `crm` | github.com/zoho/crm-oas | `crm-oas` |
| Zoho Desk | `desk` | github.com/zoho/zohodesk-oas | `zohodesk-oas` |
| Zoho WorkDrive | `workdrive` | github.com/zoho/zohoworkdrive-oas | `zohoworkdrive-oas` |
| Zoho Books | `books` | https://www.zoho.com/books/api/v3/openapi-all.zip | `books-oas` |
| Zoho Inventory | `inventory` | https://www.zoho.com/inventory/api/v1/openapi-all.zip | `inventory-oas` |

## Services that are not installed

These services publish an official spec that zoho-studio does not install. For them, use Zoho's documentation of the service:

| Service | Source | Format | API version | Layout | Operations, approx. |
|---|---|---|---|---|---|
| Analytics | github.com/zoho/analytics-oas | JSON, OpenAPI 3.1.0 | v2 | grouped files and a shared `common/…json` | 203 |
| Mail | github.com/zoho/zohomail-oas | JSON, OpenAPI 3.1.0 | v1 | a file per resource | 183 |
| Vani | github.com/zoho/vani-oas | JSON, OpenAPI 3.1.0 | v1 | a file per resource and a bundled `bundled/vani-api.json` | 173 |
| Show | github.com/zoho/zohoshow-oas | JSON, OpenAPI 3.1.0 | v1 | a file per resource and a bundled `bundled/show-api.json` | 65 |
| Lens | github.com/zoho/zoholens-oas | YAML, OpenAPI 3.0.0 | v1 | a file per operation | 23 |
| Assist | github.com/zoho/zohoassist-oas | YAML, OpenAPI 3.0.0 | v1 | a file per operation | 16 |
| Invoice | https://www.zoho.com/invoice/api/v3/openapi-all.zip | YAML, OpenAPI 3.0.0 | v3 | a file per module | 268 |
| Billing | https://www.zoho.com/billing/api/v1/openapi-all.zip | YAML, OpenAPI 3.0.0 | v1 | a file per module | 277 |
| Expense | https://www.zoho.com/expense/api/v1/openapi-all.zip | YAML, OpenAPI 3.0.0 | v1 | a file per module | 147 |
| Cliq | https://www.zoho.com/cliq/help/restapi/v3/openapi-all.zip | YAML, OpenAPI 3.0.0 | v3 | a file per module | 220 |
| Writer | the API pages at zoho.com/writer | unknown | v1 | a "Download Zoho Writer OpenAPI Document" button, no direct link to the file | — |

Operation counts come from counting `operationId` in the file text, so they are approximate. For the zip archives, the file list and the first file of each archive were checked, not the quality of the specs. Only Vani and Show state a license (Apache-2.0); the other repositories and archives state none.

Bigin and Recruit have spec repositories on GitHub that are empty.

For Projects, People, Creator, Sign, Campaigns, SalesIQ, FSM, Catalyst and Sheet, no official spec was found, neither in Zoho's GitHub organization nor on the entry pages of their API documentation.

This state was checked on 2026-12-05.
