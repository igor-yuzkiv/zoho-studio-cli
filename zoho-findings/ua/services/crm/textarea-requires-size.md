---
title: Textarea потребує розміру
service: crm
type: docs-mismatch
status: current
observed: 2026-10-13
checked: 2026-12-11
source: ZS-66, sandbox-організація, `bun run migrate`
code: packages/zoho-crm/src/migrations/definition/fields/textarea/textarea.field.ts
---

# Textarea потребує розміру

## Що відбувається

Textarea, створена без `textarea`, отримала відповідь `DEPENDENT_FIELD_MISSING` — "Dependent field
is missing"; з `textarea.type: "large"` вона створилася.

## Що каже документація

`textarea.type` необов'язковий.

## У нашому коді

`fields/textarea/textarea.field.ts` надсилає `textarea.type: "small"`, коли міграція не називає
розміру.
