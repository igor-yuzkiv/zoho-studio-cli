---
title: Blueprint називає модуль застарілим API-іменем, а фільтр приймає поточне
service: crm
type: undocumented
status: current
observed: 2026-12-07
checked: 2026-12-11
source: ZO-29, sandbox-організація, проба
code: packages/zoho-crm/src/entities/blueprint/services/pull-blueprints.service.ts
---

# Blueprint називає модуль застарілим API-іменем, а фільтр приймає поточне

## Що відбувається

Blueprint-и Deals несуть `"module": { "api_name": "Potentials", "id": "…" }` — і в списку, і в
окремому blueprint, тоді як їхні повні переходи несуть `"module": { "api_name": "Deals" }`.
`GET /settings/blueprints?module=Deals` їх повертає; `module=Potentials` відповідає 400
`INVALID_MODULE`.

## Що каже документація

Не задокументовано.

## У нашому коді

`--module` приймає поточне API-ім'я і передає його в Zoho; файли модуля розпізнаються за
`module.id`, знайденим у `GET /settings/modules`.
