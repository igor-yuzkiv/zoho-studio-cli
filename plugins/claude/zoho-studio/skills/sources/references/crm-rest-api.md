# CRM REST API

## Basics

- Base address `https://www.zohoapis.<dc>/crm/v8/`; modules and fields go by API names, not labels. Domains and scopes — [zoho-platform.md](zoho-platform.md).
- Each operation needs the scopes listed in the spec; a missing one answers `OAUTH_SCOPE_MISMATCH`.
- Lists are paged, and writes take a limited number of records per call; the limits are in `record/index.md` of the spec.
- A list that finds nothing answers `204` with an empty body, even where the spec lists only `200` (seen on `GET /settings/variables`): treat an empty answer as an empty list.
- The organization's own modules and fields are already pulled: read them from the project, as `zoho-studio instructions z-crm` describes.
- System modules refuse new fields with `400 NOT_SUPPORTED` (seen on Attachments). Before adding a field to a module, check its pulled metadata: `editable: true`, `show_as_tab: true`, `status` not `system_hidden`.

## Sources

- **The Zoho CRM OpenAPI spec** that `/zoho-studio:setup` installs (its location is in `${CLAUDE_PLUGIN_ROOT}/references/dependencies.md`) — endpoints, parameters, limits and errors. Under `v8.0/` there is a folder per resource (`record`, `coql`, `functions`, `modules`, `fields`, `layouts`, `org`, …). Read `<resource>/index.md` to pick the operation, then `operations/<operationId>/operation.md` for parameters, body and errors, and `examples/` for real error answers. The OAuth scopes are under `security` of the operation in `<resource>.yaml`. Search with `grep`; do not read a `.yaml` file whole — they are large.
- context7 `/websites/zoho_crm_developer_api_v8` — concepts and guides.
- Without context7 — https://www.zoho.com/crm/developer/docs/.
