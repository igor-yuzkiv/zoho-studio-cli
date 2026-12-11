# REST API CRM

## Basics

- Базова адреса `https://www.zohoapis.<dc>/crm/v8/`; модулі й поля — за API-назвами, а не мітками. Домени й скоупи — [platform.md](../zoho/platform.md).
- Кожна операція потребує своїх скоупів, названих у її документації; без потрібного відповідає `OAUTH_SCOPE_MISMATCH`.
- Списки посторінкові, а запис приймає обмежену кількість записів за виклик; ліміти — в описі операції.
- Список, у якому нічого не знайшлося, відповідає `204` з порожнім тілом, навіть де специфікація називає лише `200` (так відповів `GET /settings/variables`): порожню відповідь сприймай як порожній список.
- Системні модулі не приймають нових полів і відповідають `400 NOT_SUPPORTED` (так відповів Attachments). Перш ніж додати поле в модуль, перевір метадані модуля: `editable: true`, `show_as_tab: true`, `status` не `system_hidden`.

## Sources

- Специфікація OpenAPI CRM від Zoho — endpoints, параметри, скоупи й помилки кожної операції, з повними схемами і прикладами запитів поруч.
- context7 `/websites/zoho_crm_developer_api_v8` — поняття й посібники API; решта документації для розробників — `/websites/zoho_crm_developer`.
- Без context7 — https://www.zoho.com/crm/developer/llms.txt, індекс цих сторінок у Markdown ([llms-txt.md](../zoho/llms-txt.md)); самі сторінки — https://www.zoho.com/crm/developer/docs/.
