---
title: Повні переходи blueprint потребують scope, якого не покриває ZohoCRM.settings.ALL
service: crm
type: docs-mismatch
status: current
observed: 2026-12-07
checked: 2026-12-11
source: ZO-29, sandbox-організація, проба для `z-crm:blueprints:pull`
code: packages/zoho-crm/src/entities/blueprint/blueprint.utils.ts
---

# Повні переходи blueprint потребують scope, якого не покриває ZohoCRM.settings.ALL

## Що відбувається

З `ZohoCRM.settings.ALL` і без scope переходів `GET /settings/blueprints` і
`GET /settings/blueprints/{id}?include=state,transition` відповідають 200, а
`GET /settings/blueprints/transitions?ids=…` — 401 `OAUTH_SCOPE_MISMATCH` — "invalid oauth scope to
access this URL". Після додавання `ZohoCRM.settings.transitions.READ` і нового входу — 200.

## Що каже документація

`GET /settings/blueprints/transitions` потребує `ZohoCRM.settings.transitions.READ`
(blueprint_transitions.yaml:3705); про `settings.ALL` — нічого.

## У нашому коді

Scope є в налаштуваннях за замовчуванням (`packages/core/src/settings/default.settings.ts`);
`describeBlueprintPullError` називає його, коли pull зустрічає `OAUTH_SCOPE_MISMATCH`. Тексти
інструкцій (`z-crm.md`) теж його згадують.
