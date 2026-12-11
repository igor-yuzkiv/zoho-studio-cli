---
title: Zip-архіви специфікацій Books і Inventory не мають версії чи дати
service: shared
type: undocumented
status: current
observed: 2026-12-05
checked: 2026-12-11
source: ZS-69, ZS-78, завантаження `zoho.com/books/api/v3/openapi-all.zip` і `zoho.com/inventory/api/v1/openapi-all.zip`; 2026-12-11 — HEAD-запити до обох адрес
code: packages/docs/src/api/install/api-spec-install.service.ts
---

# Zip-архіви специфікацій Books і Inventory не мають версії чи дати

## Що відбувається

Архіви не несуть версії чи дати оновлення (спостереження 5 грудня; вміст 11 грудня повторно не перевірявся).

11 грудня сервер на обох адресах відповів `200` з `ETag` (сильний, вигляду `"<hex>-<hex>"`) і `Last-Modified` (`Wed, 09 Dec 2026 05:56:02 GMT` для Books, `05:56:08` для Inventory). Близькі часи вказують, **припущення**, на дату розгортання сайту, а не на зміну специфікації — як і в `llms.txt`.

## Що каже документація

Не описано.

## У нашому коді

`bun run setup` завантажує обидва архіви при кожному запуску і замінює папку лише тоді, коли змінився sha256 архіву. `ETag`/`Last-Modified` поки не використовуються.
