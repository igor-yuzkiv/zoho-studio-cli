---
title: Список віджетів — GET /settings/widgets, дві різні форми відповіді
service: crm
type: undocumented
status: current
observed: 2026-12-12
checked: 2026-12-12
source: sandbox-організація (EU), 16 віджетів; скрипт проєкту з OAuth-токеном
code: packages/zoho-crm/src/entities/widget/api/get-crm-widgets-list.request.ts
---

# Список віджетів — GET /settings/widgets, дві різні форми відповіді

## Що відбувається

`GET /crm/{version}/settings/widgets` з `Authorization: Zoho-oauthtoken …` відповідає 200 і повертає всі віджети організації: створені в ній (`source: crm`) і з установлених розширень (`source: extension`). Відповідь v2, v6 і v7 однакова байт у байт; v8 повертає ті самі віджети в іншій, біднішій формі.

| | v2 / v6 / v7 | v8 |
|---|---|---|
| масив | `crm_widgets` | `widgets` |
| id | `widgets_id` | `id` |
| хостинг | `hosting: "External"` або `"Internal"`, `base_url`, `file_name` | `hosting: { type: "external" \| "zoho", url, file_name }` |
| стан | `active`, `enabled`, `installed` | `state: "active"`, `associated` |
| `start_url` | є | немає |
| `version` (версія завантаженого пакета, лише Internal) | є | немає |
| `permissions` | є | немає |
| `associated_places` (`{ name: "WEBTAB" \| "RELATED_LIST" \| …, id }`) | є | немає |

Спільні поля: `name`, `api_name`, `type`, `source`, `description`, `mobile_compatible`, `created_time`, `created_by`, `modified_time`, `modified_by`.

- `type`: `webtab`, `related_list`, `custom_button`, `settings_widget`, `setup_page`, `telephony` — те, що було в організації; повний перелік не відомий.
- `api_name` — `null` у віджетів розширень без простору імен (6 із 16); у решти розширень він має префікс простору імен: `callture__Dialer`.
- `created_by` і `modified_by` — `null` в усіх 16; `created_time` — `null` у старих віджетів.
- Віджет, розміщений у Zoho, має `file_name: "src.zip"` і `version`; сам пакет завантажує [widget-download-archive.md](widget-download-archive.md).

## Що каже документація

Нічого: ендпоінта немає ні в специфікаціях OpenAPI CRM v8, ні в `llms.txt` документації CRM, ні серед сторінок `docs/api/v2|v3|v8/`. ZDK CLI від Zoho віджети викачує, тож API існує, але не описаний.

## Обхідний шлях

Брати v7: лише вона має `start_url`, `associated_places` і `version`, без яких віджет не відтворити. Для назв файлів не покладатися на `api_name` — у частини віджетів його немає.

## У нашому коді

`z-crm:widgets:pull` завжди звертається до v7 (`crmWidgetsApiVersion`), а назву файлу бере з `api_name`, без нього — з `name`.
