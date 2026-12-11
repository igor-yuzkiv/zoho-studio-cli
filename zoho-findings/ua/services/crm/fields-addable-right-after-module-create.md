---
title: Поля можна додавати одразу після створення модуля
service: crm
type: undocumented
status: current
observed: 2026-10-13
checked: 2026-12-11
source: ZS-59, sandbox-організація, проба
code: packages/zoho-crm/src/migrations/running/migration-runner.service.ts
---

# Поля можна додавати одразу після створення модуля

## Що відбувається

`POST /settings/fields?module=<новий модуль>` вдався з першої спроби, без затримки.

## Що каже документація

Не задокументовано.

## У нашому коді

Runner створює поля одразу, без повторних спроб.
