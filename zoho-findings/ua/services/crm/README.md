# Знахідки про Zoho CRM

## Модулі

- [module-labels-and-api-name-format.md](module-labels-and-api-name-format.md) — мітки модуля з пробілами та API-ім'я з `_` приймаються попри патерн специфікації
- [module-create-returns-only-id.md](module-create-returns-only-id.md) — створення модуля повертає лише id, API-ім'я треба шукати за id
- [fields-addable-right-after-module-create.md](fields-addable-right-after-module-create.md) — поля можна додавати одразу після створення модуля, без затримки
- [new-module-system-fields.md](new-module-system-fields.md) — список системних полів нового модуля
- [modules-cannot-be-deleted.md](modules-cannot-be-deleted.md) — у v8 немає видалення модулів через API

## Поля

- [field-own-api-name-accepted.md](field-own-api-name-accepted.md) — власне `api_name` поля приймається при створенні, хоча специфікація його не дозволяє
- [picklist-over-ten-values-and-none.md](picklist-over-ten-values-and-none.md) — picklist приймає понад 10 значень, Zoho додає `-None-` першим
- [field-create-answers-207-per-field.md](field-create-answers-207-per-field.md) — створення полів відповідає 207 з результатом на кожне поле; `maxItems: 5` у схемі — помилка друку
- [field-payloads-per-type.md](field-payloads-per-type.md) — робочі payload-и для 17 типів полів
- [static-text-tooltip-allowed-types.md](static-text-tooltip-allowed-types.md) — `static_text` tooltip лише на полях, куди вводять текст, інакше `DEPENDENT_MISMATCH`
- [textarea-requires-size.md](textarea-requires-size.md) — textarea без `textarea.type` отримує `DEPENDENT_FIELD_MISSING`
- [fields-not-supported-in-system-modules.md](fields-not-supported-in-system-modules.md) — поле в системному модулі (Attachments) отримує `400 NOT_SUPPORTED`

## Функції

- [function-api-name-unique-immutable.md](function-api-name-unique-immutable.md) — API-ім'я функції унікальне без урахування регістру (`DUPLICATE_DATA`) і не змінюється (`NOT_ALLOWED`)
- [function-code-normalized-on-save.md](function-code-normalized-on-save.md) — Zoho відкидає початкові табуляції й кінцевий перенос у збереженому коді
- [function-compilation-error-top-level.md](function-compilation-error-top-level.md) — `COMPILATION_ERROR` приходить на верхньому рівні з `details.errors` (line, index, message)
- [function-create-returns-only-id.md](function-create-returns-only-id.md) — створення повертає лише id; changelog через GET не прочитати
- [function-declaration-name-case-insensitive.md](function-declaration-name-case-insensitive.md) — ім'я в оголошенні `<category>.<name>` порівнюється без урахування регістру
- [function-metadata-as-text-field.md](function-metadata-as-text-field.md) — `metadata` у `POST /settings/functions` — текстове поле form-data; як файл дає `INVALID_REQUEST`
- [function-return-type-by-category.md](function-return-type-by-category.md) — тип повернення перевіряється за категорією під час компіляції
- [function-run-without-saving.md](function-run-without-saving.md) — незадокументований `POST …/actions/test`: запуск коду без збереження, запит і відповідь
- [function-update-deleted-invalid-data.md](function-update-deleted-invalid-data.md) — `PUT` видаленої функції відповідає `INVALID_DATA`

## Blueprints

- [blueprint-transitions-scope.md](blueprint-transitions-scope.md) — повні переходи потребують `ZohoCRM.settings.transitions.READ`, `settings.ALL` не покриває
- [blueprint-brief-transitions.md](blueprint-brief-transitions.md) — blueprint дає короткі переходи, повні — лише через `transitions?ids=`
- [blueprint-legacy-module-name.md](blueprint-legacy-module-name.md) — blueprint називає Deals як `Potentials`, фільтр приймає лише `Deals`
- [blueprint-transition-inputs-exceed-spec.md](blueprint-transition-inputs-exceed-spec.md) — `during_inputs` буває понад 2 і з типом `notes`
- [blueprint-parts-order-unstable.md](blueprint-parts-order-unstable.md) — порядок states, transitions та inputs змінюється з кожним запитом
- [blueprint-transition-actions-and-ids-limit.md](blueprint-transition-actions-and-ids-limit.md) — `actions` приходять як посилання `{name, id, type}`; 50 ids на запит — припущення
- [blueprint-batch-transitions-without-criteria.md](blueprint-batch-transitions-without-criteria.md) — `transitions?ids=` повертає `criteria` як `null`, `transitions/{id}` — заповненими

## Змінні та організація

- [variable-groups-of-plugins-reject-variables.md](variable-groups-of-plugins-reject-variables.md) — групи змінних із `source` плагіна відповідають `INVALID_DATA`, потрібна група `crm`
- [variables-list-empty-answers-204.md](variables-list-empty-answers-204.md) — список змінних без змінних відповідає 204 з порожнім тілом
- [org-record-names-no-data-center.md](org-record-names-no-data-center.md) — `GET /org` не називає дата-центр, він видно лише з `api.baseUrl`
- [org-type-sandbox.md](org-type-sandbox.md) — sandbox має `type: sandbox`, значення для production невідоме

## Widgets

- [widgets-list-undocumented.md](widgets-list-undocumented.md) — `GET /settings/widgets` працює, але не задокументований; v2/v6/v7 повніші за v8 (`start_url`, `associated_places`, `version`); `api_name` буває `null`
- [widget-download-archive.md](widget-download-archive.md) — `GET /settings/widgets/{id}/actions/download` з OAuth-токеном віддає `src.zip` віджета, розміщеного в Zoho: зібраний `app/`
- [widget-sdk-trusts-service-origin.md](widget-sdk-trusts-service-origin.md) — SDK 1.5 приймає повідомлення від батька з origin із `serviceOrigin`, а не лише з домену Zoho; рукостискання REGISTER/SET_CONTEXT
- [widget-sdk-service-origin-after-first-question-mark.md](widget-sdk-service-origin-after-first-question-mark.md) — SDK читає `serviceOrigin` з усього після першого `?`, разом із hash; параметр треба ставити в кінець адреси
- [widget-sdk-crm-event-categories.md](widget-sdk-crm-event-categories.md) — усі виклики `ZOHO.CRM.*` ідуть як `CRM_EVENT` з `data.category`; відповідь `EVENT_RESPONSE`/`EVENT_RESPONSE_FAILURE`
- [widget-sdk-listeners-after-init-never-fire.md](widget-sdk-listeners-after-init-never-fire.md) — `on()` після `init()` мовчки не діє
- [widget-served-from-zappsusercontent.md](widget-served-from-zappsusercontent.md) — віджет відкривається з `*.zappsusercontent.<dc>`, домен API — `www.zohoapis.<dc>`
- [widget-connection-invoke-wraps-status-message.md](widget-connection-invoke-wraps-status-message.md) — `CONNECTION.invoke` повертає тіло сервісу в `details.statusMessage`
- [widget-zrc-relative-crm-path-as-user.md](widget-zrc-relative-crm-path-as-user.md) — `zrc` з відносним `/crm/` викликає CRM від імені користувача, без connection і scopes
- [widget-zrc-file-access-denied.md](widget-zrc-file-access-denied.md) — `File` з picker через `zrc` падає з `net::ERR_ACCESS_DENIED`; обхід — `arrayBuffer()`/`Blob`
- [widget-sdk-org-variables-read-only.md](widget-sdk-org-variables-read-only.md) — SDK 1.5 має лише `getOrgVariable`; запис — через REST API
- [widget-zrc-asks-parent-url.md](widget-zrc-asks-parent-url.md) — перед запитом `zrc` SDK шле `GET_PARENT_URL`, потім `ZRC_REQUEST` з абсолютним `url`
- [widget-zrc-reject-shape.md](widget-zrc-reject-shape.md) — `zrc` відхиляє з `{ error, request, response }`, а не з `details`
- [single-static-resource-and-widget-undocumented.md](single-static-resource-and-widget-undocumented.md) — `/settings/static_resources/{id}` і `/settings/widgets/{id}` відповідають 200, хоч їх немає в специфікаціях
