# REST API CRM

## Basics

- Базова адреса `https://www.zohoapis.<dc>/crm/v8/`; модулі й поля — за API-назвами, а не мітками. Домени й скоупи — [zoho-platform.md](zoho-platform.md).
- Кожна операція потребує скоупів, перелічених у специфікації; без потрібного відповідає `OAUTH_SCOPE_MISMATCH`.
- Списки посторінкові, а запис приймає обмежену кількість записів за виклик; ліміти — у `record/index.md` специфікації.
- Власні модулі й поля організації вже завантажені: читай їх із проєкту, як описує `zoho-studio instructions z-crm`.

## Sources

- **OpenAPI-специфікація Zoho CRM**, яку ставить `/zoho-studio:setup` (де вона лежить — у `${CLAUDE_PLUGIN_ROOT}/references/dependencies.md`), — endpoints, параметри, ліміти й помилки. У `v8.0/` по папці на ресурс (`record`, `coql`, `functions`, `modules`, `fields`, `layouts`, `org`, …). Прочитай `<resource>/index.md`, щоб вибрати операцію, потім `operations/<operationId>/operation.md` — параметри, тіло й помилки, і `examples/` — справжні відповіді з помилками. Скоупи OAuth — у `security` операції в `<resource>.yaml`. Шукай через `grep`; не читай `.yaml` цілком — файли великі.
- context7 `/websites/zoho_crm_developer_api_v8` — поняття й посібники.
- Без context7 — https://www.zoho.com/crm/developer/docs/.
