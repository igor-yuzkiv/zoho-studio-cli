---
title: Пакетний запит переходів не повертає критеріїв
service: crm
type: docs-mismatch
status: current
observed: 2026-12-18
checked: 2026-12-18
source: ZS-100, sandbox-організація, порівняння двох запитів по 31 переходу
code: packages/zoho-crm/src/entities/blueprint/api/get-blueprint-transition.request.ts
---

# Пакетний запит переходів не повертає критеріїв

## Що відбувається

`GET /settings/blueprints/transitions?ids=<id,id,…>` повертає `criteria` переходу і
`during_inputs[].validation_filter.criteria` як `null`, навіть коли їх налаштовано.
`GET /settings/blueprints/transitions/{id}` для того самого переходу повертає їх заповненими.

На blueprint-і з 31 переходом: 17 записів однакові в обох запитах, 10 відрізняються лише
`criteria`, 4 — лише `during_inputs[].validation_filter.criteria`. Решта полів збігається.

## Що каже документація

Обидва запити описано як такі, що повертають повний запис переходу з `criteria`.

## Обхідний шлях

Запитувати переходи по одному.

## У нашому коді

Повний pull лишається пакетним (менше запитів); `z-crm:blueprints:pull --id` запитує кожен перехід
окремо й зберігає критерії.
