---
title: Оновлення видаленої функції відповідає INVALID_DATA
service: crm
type: undocumented
status: current
observed: 2026-10-18
checked: 2026-12-11
source: ZS-79, sandbox-організація (EU), проба
code: packages/zoho-crm/src/entities/function/services/deploy-function.service.ts
---

# Оновлення видаленої функції відповідає INVALID_DATA

## Що відбувається

`PUT /settings/functions/{id}` після видалення функції відповідає
`400 { "code": "INVALID_DATA", "message": "invalid data", "details": { "resource_path_index": 2 } }`.

## Що каже документація

`INVALID_DATA` для недійсного id функції (publish-function).

## У нашому коді

`FunctionRequestError` несе код, тож deploy відрізняє цей випадок: при `INVALID_DATA` і заданому
`id` пропонує скинути `id` у null в deploy-файлі, щоб створити функцію знову.
