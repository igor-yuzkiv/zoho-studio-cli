---
title: Static text tooltip приймається лише на полях, у які вводять текст
service: crm
type: docs-mismatch
status: current
observed: 2026-10-13
checked: 2026-12-11
source: ZS-66, sandbox-організація, `bun run migrate` з одним полем кожного типу
code: packages/zoho-crm/src/migrations/definition/fields/field-type.types.ts
---

# Static text tooltip приймається лише на полях, у які вводять текст

## Що відбувається

`static_text` прийнявся на text, email, phone, website, integer, bigint, double, percent, currency
і lookup. На date, datetime, boolean, picklist, multiselectpicklist і userlookup Zoho відповів
`DEPENDENT_MISMATCH` — "Invalid tooltip type static_text for data type <type>". textarea не
перевірено: вона спершу впала з іншої причини (див. `textarea-requires-size.md`).

## Що каже документація

`tooltip.name` — `static_text` або `info_icon` для будь-якого поля; значення — щонайбільше 35
символів для `static_text` і 255 для `info_icon` (fields.yaml:4105-4130).

## У нашому коді

`staticTextTooltip` кожного типу поля дозволяє `static_text` лише на прийнятих типах (textarea
виключена, доки не перевірена); валідація міграції обмежує текст 35 символами
(`maxStaticTextTooltipLength` у `migration-definition.schemas.ts`).
