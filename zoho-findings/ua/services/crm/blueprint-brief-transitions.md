---
title: Blueprint перелічує свої переходи лише коротко
service: crm
type: undocumented
status: current
observed: 2026-12-07
checked: 2026-12-11
source: ZO-29, sandbox-організація, проба
code: packages/zoho-crm/src/entities/blueprint/services/pull-blueprints.service.ts
---

# Blueprint перелічує свої переходи лише коротко

## Що відбувається

Кожен перехід у blueprint несе лише `id`, `name`, `api_name`, `colour_code`, `trigger_type`,
`transition_type`, `global`, `unsupported_features_present`. `owners`, `criteria`, `during_inputs`
і `actions` приходять лише з `GET /settings/blueprints/transitions?ids=<id,id,…>`. Без `include`
у blueprint зовсім немає `states` і `transitions`.

## Що каже документація

`include=transition` додає `transitions` до blueprint (blueprints.yaml:19992-20003); їхня форма там
не розписана.

## У нашому коді

Pull замінює короткі переходи повними записами.
