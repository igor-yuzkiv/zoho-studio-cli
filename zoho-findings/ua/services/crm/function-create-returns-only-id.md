---
title: Створення функції повертає лише id; changelog назад не прочитати
service: crm
type: undocumented
status: current
observed: 2026-10-18
checked: 2026-12-11
source: ZS-79, sandbox-організація (EU), проба
code: packages/zoho-crm/src/entities/function/api/create-function.request.ts
---

# Створення функції повертає лише id; changelog назад не прочитати

## Що відбувається

Створення відповідає `201 { "functions": [{ "code": "SUCCESS", "details": { "id": "…" } }] }`;
оновлення відповідає `200` у тій самій формі. `GET /settings/functions/{id}` повертає
`return_type`, `category`, `runtime`, `description`, `state: "active"`, але не changelog.

## Що каже документація

Те саме щодо id (create-function, Sample Response); changelog у схемі відповіді get відсутній.

## У нашому коді

`createFunctionRequest` повертає id; історію розгортань (`deployments` з `changelog`) зберігаємо
локально в deploy-файлі.
