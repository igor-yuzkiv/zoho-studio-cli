# REST API CRM

## Basics

- Базова адреса `https://www.zohoapis.<dc>/crm/v8/`; модулі й поля — за API-назвами, а не мітками. Домени й скоупи — [zoho-platform.md](zoho-platform.md).
- Кожна операція потребує своїх скоупів (`zoho-studio docs:api:show <operationId> --service crm`); без потрібного відповідає `OAUTH_SCOPE_MISMATCH`.
- Списки посторінкові, а запис приймає обмежену кількість записів за виклик; ліміти — в описі операції (`docs:api:show`).
- Список, у якому нічого не знайшлося, відповідає `204` з порожнім тілом, навіть де специфікація називає лише `200` (так відповів `GET /settings/variables`): порожню відповідь сприймай як порожній список.
- Власні модулі й поля організації вже завантажені: читай їх із проєкту, як описує `zoho-studio instructions z-crm`.
- Системні модулі не приймають нових полів і відповідають `400 NOT_SUPPORTED` (так відповів Attachments). Перш ніж додати поле в модуль, перевір його завантажені метадані: `editable: true`, `show_as_tab: true`, `status` не `system_hidden`.

## Sources

- **`zoho-studio docs:api`** по специфікації CRM, яку ставить `/zoho-studio:setup`, — endpoints, параметри, скоупи й помилки: `docs:api:search <слова> --service crm`, щоб вибрати операцію, `docs:api:show <operationId> --service crm` — її картка. Картка закінчується шляхом до markdown-опису операції від Zoho: читай його, коли потрібні повні схеми чи приклади запитів поруч із ним.
- context7 `/websites/zoho_crm_developer_api_v8` — поняття й посібники.
- Без context7 — https://www.zoho.com/crm/developer/docs/.
