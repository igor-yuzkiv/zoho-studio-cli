---
title: Порядок частин blueprint змінюється з кожним запитом
service: crm
type: undocumented
status: current
observed: 2026-12-07
checked: 2026-12-11
source: ZO-29, sandbox-організація, послідовні запуски `z-crm:blueprints:pull`
code: packages/zoho-crm/src/entities/blueprint/blueprint.utils.ts
---

# Порядок частин blueprint змінюється з кожним запитом

## Що відбувається

Коли в Zoho нічого не змінювалося, два запити поспіль повертають `states`, короткі `transitions`,
повні переходи з `transitions?ids=` і `during_inputs` переходу в різному порядку.

## Що каже документація

Не задокументовано.

## У нашому коді

`sortBlueprintParts` сортує їх (за id; inputs — за `sequence`) перед записом файлу.
