---
title: Новий модуль приходить із системними полями
service: crm
type: undocumented
status: current
observed: 2026-10-13
checked: 2026-12-11
source: ZS-59, sandbox-організація, проба
code: packages/zoho-crm/src/migrations/planning/migration-checks.service.ts
---

# Новий модуль приходить із системними полями

## Що відбувається

Новий модуль має поля `Name` (`<Singular> Name`), `Owner` (`<Singular> Owner`), `Record_Image`
(`<Singular> Image`), `Email`, `Secondary_Email`, `Email_Opt_Out`, `Created_By`, `Modified_By`,
`Created_Time`, `Modified_Time`, `Last_Activity_Time`, `Tag`, `Currency`, `Exchange_Rate`,
`Locked__s`, `Record_Status__s`, `Unsubscribed_Mode`, `Unsubscribed_Time`, `id`.

**Припущення:** `Currency` і `Exchange_Rate` є лише з увімкненою мультивалютністю.

## Що каже документація

Не задокументовано, крім поля відображення за замовчуванням.

## У нашому коді

Перевірки міграцій вважають ці поля зайнятими в `create`.
