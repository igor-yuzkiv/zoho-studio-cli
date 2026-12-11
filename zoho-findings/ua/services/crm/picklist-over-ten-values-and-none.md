---
title: Picklist приймає понад 10 значень, а Zoho додає "-None-"
service: crm
type: docs-mismatch
status: current
observed: 2026-10-13
checked: 2026-12-11
source: ZS-59, sandbox-організація, проба
code: packages/zoho-crm/src/migrations/definition/fields/picklist/picklist.field.ts
---

# Picklist приймає понад 10 значень, а Zoho додає "-None-"

## Що відбувається

Picklist із 12 значеннями створився; збережене поле починається з `-None-` перед переданими
значеннями.

## Що каже документація

`pick_list_values` приймає щонайбільше 10 елементів на запит (`maxItems: 10`, зараз
fields.yaml:4303).

## У нашому коді

Обмеження на кількість значень picklist немає. Те, що Zoho додає `-None-`, код не використовує і
локально не перевірене.
