# COQL

## Basics

- A SELECT-only query language over CRM records: `POST /crm/v8/coql` with `{"select_query": "…"}`, which needs `ZohoCRM.coql.READ` together with read access to the module.
- Field and module API names only; `LIMIT offset, count` — the offset comes first; three or more WHERE criteria need brackets, as `((A and B) and C)`.
- A field's type, which decides how it can be filtered, is in the field's metadata.

## Sources

- context7 `/websites/zoho_crm_developer_api_v8` — syntax, joins and limits.
- Zoho's OpenAPI spec of the CRM (see [rest-api.md](rest-api.md)) — error answers in `coql/operations/executeCOQLQuery/examples/`.
- Without context7 — https://www.zoho.com/crm/developer/llms.txt, the index of these pages as Markdown ([llms-txt.md](../zoho/llms-txt.md)); the pages themselves — https://www.zoho.com/crm/developer/docs/.
