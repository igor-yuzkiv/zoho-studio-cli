# COQL

## Basics

- Мова запитів лише на SELECT по записах CRM: `POST /crm/v8/coql` з `{"select_query": "…"}`, що потребує `ZohoCRM.coql.READ` разом із доступом на читання модуля.
- Лише API-назви полів і модулів; `LIMIT offset, count` — зсув іде першим; три й більше умов у WHERE потребують дужок, як `((A and B) and C)`.
- Тип поля, від якого залежить, як його фільтрувати, — у метаданих поля.

## Sources

- context7 `/websites/zoho_crm_developer_api_v8` — синтаксис, join і ліміти.
- Специфікація OpenAPI CRM від Zoho (див. [rest-api.md](rest-api.md)) — відповіді з помилками в `coql/operations/executeCOQLQuery/examples/`.
- Без context7 — https://www.zoho.com/crm/developer/llms.txt, індекс цих сторінок у Markdown ([llms-txt.md](../zoho/llms-txt.md)); самі сторінки — https://www.zoho.com/crm/developer/docs/.
