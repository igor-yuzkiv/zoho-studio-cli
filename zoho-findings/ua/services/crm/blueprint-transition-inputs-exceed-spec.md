---
title: Перехід може збирати більше inputs, ніж дозволяє специфікація, зокрема notes
service: crm
type: docs-mismatch
status: needs-recheck
observed: 2026-12-07
checked: 2026-12-07
source: ZO-29, sandbox-організація, проба
---

# Перехід може збирати більше inputs, ніж дозволяє специфікація, зокрема notes

## Що відбувається

Один перехід повернув три inputs: два з `"type": "field"` і один з `"type": "notes"` без `field`.

## Що каже документація

`during_inputs` має `maxItems: 2`, елементи — поле або checklist
(blueprint_transitions.yaml:14339-14355).

## Що перевірити в Zoho

Повторити `GET /settings/blueprints/transitions?ids=…` для переходу з трьома й більше inputs,
зокрема з notes, і подивитися форму кожного.

## У нашому коді

Від цього ніщо не залежить; inputs зберігаються так, як їх повертає Zoho.
