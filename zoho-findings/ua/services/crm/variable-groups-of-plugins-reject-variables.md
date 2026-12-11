---
title: Групи змінних плагінів не приймають нових змінних
service: crm
type: undocumented
status: needs-recheck
observed: 2026-11-28
checked: 2026-11-28
source: ZO-TL-2, EU sandbox-організація, `POST /crm/v8/settings/variables` з віджета
---

# Групи змінних плагінів не приймають нових змінних

## Що відбувається

В організації були лише групи з `source` `platform_plugin` і `market_place_plugin`; створення
змінної в одній з них відповіло `INVALID_DATA` з `json_path` `$.variables[0].variable_group.id`.
Використовувати треба групу з `source: crm`; коли в організації такої немає, її має створити
людина.

**Припущення:** кожна група, чий `source` не `crm`, відмовляє в нових змінних.

## Що каже документація

`variable_group` має поле `source`, без жодного слова про те, які групи приймають нові змінні.

## Що перевірити в Zoho

Створити змінну в групі з `source: crm` і в групі кожного іншого `source`.

## У нашому коді

Поки нічого.
