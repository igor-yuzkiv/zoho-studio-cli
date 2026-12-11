---
title: zrc відхиляє проміс з { error, request, response }, а не з details
service: crm
type: docs-mismatch
status: needs-recheck
observed: 2026-11-29
checked: 2026-11-29
source: EU sandbox-організація, невдалий `POST /crm/v8/settings/fields` через `zrc` у тесті WorkDrive-віджета
---

# zrc відхиляє проміс з { error, request, response }, а не з details

## Що відбувається

Проміс відхилився об'єктом без `details`; `JSON.stringify` дав `{"error":{},"request":{},"response":{}}`, тому віджет показав "Unknown error". Читання статусу з `response.status` і помилки Zoho з `response.data` (з запасним варіантом `data`) показало справжню відповідь — `400 NOT_SUPPORTED`.

**Припущення:** та сама форма для кожного методу `zrc` і для запиту через connection; `error`, `request` і `response` містять більше, ніж показав `JSON.stringify` (неперелічувані властивості).

## Що каже документація

Документація SDK описує помилку як `{ name, message, status, details }`.

## Що перевірити

Форму відхилення для інших методів `zrc` і для запиту з `connection`, а також повний вміст `error`, `request`, `response`.

## У нашому коді

Поки нічого; емулятор відхиляє рівно тим, що мок дає в `$reject`, а шаблон моків `z-crm:widgets:make` показує цю форму в прикладі.
