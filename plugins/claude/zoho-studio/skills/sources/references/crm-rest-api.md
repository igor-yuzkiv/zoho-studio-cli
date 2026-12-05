# CRM REST API

## Basics

- Base address `https://www.zohoapis.<dc>/crm/v8/`; modules and fields go by API names, not labels. Domains and scopes — [zoho-platform.md](zoho-platform.md).
- Each operation needs its scopes (`zoho-studio docs:api:show <operationId> --service crm`); a missing one answers `OAUTH_SCOPE_MISMATCH`.
- Lists are paged, and writes take a limited number of records per call; the limits are in the description of the operation (`docs:api:show`).
- A list that finds nothing answers `204` with an empty body, even where the spec lists only `200` (seen on `GET /settings/variables`): treat an empty answer as an empty list.
- The organization's own modules and fields are already pulled: read them from the project, as `zoho-studio instructions z-crm` describes.
- System modules refuse new fields with `400 NOT_SUPPORTED` (seen on Attachments). Before adding a field to a module, check its pulled metadata: `editable: true`, `show_as_tab: true`, `status` not `system_hidden`.

## Sources

- **`zoho-studio docs:api`** on the CRM spec that `/zoho-studio:setup` installs — endpoints, parameters, scopes and errors: `docs:api:search <words> --service crm` to pick the operation, `docs:api:show <operationId> --service crm` for its card. The card ends with the path to Zoho's markdown of the operation: read it when you need the full schemas or the request examples next to it.
- context7 `/websites/zoho_crm_developer_api_v8` — concepts and guides.
- Without context7 — https://www.zoho.com/crm/developer/docs/.
