---
title: Тип повернення перевіряється за категорією під час компіляції
service: crm
type: undocumented
status: current
observed: 2026-10-18
checked: 2026-12-11
source: ZS-79, sandbox-організація (EU), проба
code: packages/zoho-crm/src/zoho-crm.config.ts
---

# Тип повернення перевіряється за категорією під час компіляції

## Що відбувається

Standalone-функція, оголошена як `void`, відповідає `COMPILATION_ERROR` з "Invalid return type
'void' for category 'Standalone'. Allowed types: [string]". Пробували лише Standalone.

## Що каже документація

Button, Related List, Standalone → `string`; Automation → `void` або `string`; Schedule, Signals →
`void`; Validation Rule → `map` (create-function, "Categories and Return Types").

**Припущення:** решта категорій перевіряються так само, за цією таблицею.

## У нашому коді

`delugeReturnTypesByCategory` у `zoho-crm.config.ts`; scaffold відмовляє в будь-якому іншому типі
повернення.
