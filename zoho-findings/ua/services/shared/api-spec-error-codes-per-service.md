---
title: Кожен сервіс записує коди помилок у специфікації OpenAPI по-своєму
service: shared
type: undocumented
status: current
observed: 2026-12-05
checked: 2026-12-11
source: ZS-69, ZS-79, читання специфікацій CRM, Desk і WorkDrive під час збирання довідки для агентів
code: packages/docs/src/api/build/api-operation-card.builder.ts
---

# Кожен сервіс записує коди помилок у специфікації OpenAPI по-своєму

## Що відбувається

- CRM кладе код у властивість `code` значень прикладів відповіді;
- WorkDrive називає кожен приклад відповіді кодом, а повідомлення кладе в його `summary` (`R801: "Resource with same name exists"`);
- Desk перелічує коди як `enum` на `errorCode` у схемі спільного `Common.json`, до якої веде `$ref` в інший файл.

## Що каже документація

Не описано; в OpenAPI немає поля для коду помилки.

## У нашому коді

Builder карток операцій `@zoho-studio/docs` читає всі три форми.
