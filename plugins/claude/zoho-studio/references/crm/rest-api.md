# CRM REST API

## Basics

- Base address `https://www.zohoapis.<dc>/crm/v8/`; modules and fields go by API names, not labels. Domains and scopes — [platform.md](../zoho/platform.md).
- Each operation needs its scopes, named in its documentation; a missing one answers `OAUTH_SCOPE_MISMATCH`.
- Lists are paged, and writes take a limited number of records per call; the limits are in the description of the operation.
- A list that finds nothing answers `204` with an empty body, even where the spec lists only `200` (seen on `GET /settings/variables`): treat an empty answer as an empty list.
- System modules refuse new fields with `400 NOT_SUPPORTED` (seen on Attachments). Before adding a field to a module, check the module's metadata: `editable: true`, `show_as_tab: true`, `status` not `system_hidden`.

## Sources

- Zoho's OpenAPI spec of the CRM — endpoints, parameters, scopes and errors of each operation, with the full schemas and request examples next to it.
- context7 `/websites/zoho_crm_developer_api_v8` — concepts and guides of the API; the rest of the developer docs — `/websites/zoho_crm_developer`.
- Without context7 — https://www.zoho.com/crm/developer/llms.txt, the index of these pages as Markdown ([llms-txt.md](../zoho/llms-txt.md)); the pages themselves — https://www.zoho.com/crm/developer/docs/.
