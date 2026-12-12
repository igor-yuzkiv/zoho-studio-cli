---
title: Пакет віджета — GET /settings/widgets/{id}/actions/download
service: crm
type: undocumented
status: current
observed: 2026-12-12
checked: 2026-12-12
source: sandbox-організація (EU); запит вебінтерфейсу CRM (DevTools), скрипт проєкту з OAuth-токеном
code: packages/zoho-crm/src/entities/widget/api/download-crm-widget-build.request.ts
---

# Пакет віджета — GET /settings/widgets/{id}/actions/download

## Що відбувається

Вебінтерфейс CRM завантажує пакет віджета, розміщеного в Zoho, запитом `GET /crm/v7/settings/widgets/{id}/actions/download` на свій домен (`crmsandbox.zoho.eu`). Той самий запит на API-домені з `Authorization: Zoho-oauthtoken …` теж працює: 200, `Content-Type: application/zip;charset=UTF-8`, `Content-Disposition: attachment;filename*=''src.zip`.

Архів — те, що завантажили в Zoho: зібраний `app/` проєкту zet, без вихідного коду. Приклад (віджет на Vite, 72 КБ):

```text
app/index.html
app/assets/index-Cut7a2II.js
app/assets/index-DA0hijH_.css
app/assets/DiagnosticPanel-C6P8JJSW.js
```

## Що каже документація

Нічого: ендпоінт не описаний ніде, де шукали ([widgets-list-undocumented.md](widgets-list-undocumented.md)).

## Що не перевірено

- v8 і інші версії — пробували лише v7.
- Відповідь для віджета з `hosting: "External"` — у нього пакета немає.
- Чи це останній завантажений пакет, чи можна попросити інший `version`.

## У нашому коді

Кнопка **Download build** у `zoho-studio browser` бере пакет цим запитом (v7) для віджета з `hosting: "Internal"` і перевіряє, що відповідь — zip; у проєкт нічого не пише.
