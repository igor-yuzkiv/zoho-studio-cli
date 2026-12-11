---
title: File, надісланий через zrc, падає з net::ERR_ACCESS_DENIED
service: crm
type: bug
status: needs-recheck
observed: 2026-11-28
checked: 2026-11-28
source: ZO-TL-2, EU sandbox-організація, завантаження файлу з `<input type="file">` через `zrc` з connection
---

# File, надісланий через zrc, падає з net::ERR_ACCESS_DENIED

## Що відбувається

Запит упав у браузері з `net::ERR_ACCESS_DENIED` на `…/__tunnel`.

**Припущення:** `zrc` передає тіло сторінці CRM, яка не може прочитати `File`, що належить file picker фрейму віджета.

## Що каже документація

Не описано.

## Обхідний шлях

Спершу прочитати файл у пам'ять (`await file.arrayBuffer()`) і надіслати як `Blob` — так завантаження спрацювало.

## Що перевірити

Чи помилка повторюється і без `connection` (відносний шлях `/crm/`).

## У нашому коді

Поки нічого; правило є в довідці плагіна `references/crm/widgets/embedded-sdk.md`.
