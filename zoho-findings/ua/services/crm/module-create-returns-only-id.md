---
title: Створення модуля повертає лише його id
service: crm
type: limitation
status: current
observed: 2026-10-13
checked: 2026-12-11
source: ZS-59, sandbox-організація, проба
code: packages/zoho-crm/src/migrations/running/migration-runner.service.ts
---

# Створення модуля повертає лише його id

## Що відбувається

Відповідь — `{ "modules": [{ "code": "SUCCESS", "details": { "id": "…" } }] }`; API-ім'я, яке
згенерував Zoho, доводиться шукати за id у `GET /settings/modules`.

## Що каже документація

Те саме (modules.yaml:1521).

## У нашому коді

Runner міграцій шукає модуль за id, коли міграція не дала API-імені.
