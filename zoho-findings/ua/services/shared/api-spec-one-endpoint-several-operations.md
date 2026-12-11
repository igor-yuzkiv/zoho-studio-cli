---
title: Один endpoint описаний у специфікації кількома операціями
service: shared
type: undocumented
status: current
observed: 2026-12-05
checked: 2026-12-11
source: ZS-69, специфікації WorkDrive і CRM
code: packages/docs/src/api/read/api-docs-search.service.ts
---

# Один endpoint описаний у специфікації кількома операціями

## Що відбувається

У WorkDrive `POST /api/v1/files` — це `Create_Folder` у `folders.json`, без `409`, і `Create_New_File` у `files_folders.json`, з `409` `R801`.

5 грудня в специфікації CRM нарахували 712 унікальних `operationId` на 573 унікальні пари метод+шлях. 11 грудня в установленій специфікації CRM v8.0 розбір усіх YAML-файлів дав 573 операції на 573 пари, без повторів; тож для CRM це вже не підтверджується (можливо, тоді рахували інакше або специфікація змінилася).

## Що каже документація

Не описано.

## У нашому коді

`docs:api:search` показує кожну операцію, тож для одного шляху з'являються обидві.
