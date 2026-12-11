---
title: CONNECTION.invoke загортає відповідь сервісу в details.statusMessage
service: crm
type: docs-mismatch
status: needs-recheck
observed: 2026-11-28
checked: 2026-11-28
source: ZO-TL-2, EU sandbox-організація, віджет викликає WorkDrive і CRM через connections
code: packages/zoho-crm/src/entities/widget/emulator/widget-session.service.ts
---

# CONNECTION.invoke загортає відповідь сервісу в details.statusMessage

## Що відбувається

Проміс `ZOHO.CRM.CONNECTION.invoke(name, data)` розв'язується з `{ code, details: { statusMessage } }`, де `statusMessage` містить тіло відповіді зовнішнього сервісу. Віджет, що читав тіло на верхньому рівні, нічого не знаходив; розгортання `details.statusMessage` спрацювало.

**Припущення:** чи `statusMessage` — JSON-рядок чи вже розібраний об'єкт (віджет приймав обидва, і ніхто не записав, що прийшло); значення `code` (припускаємо `SUCCESS`); форма відповіді, коли сервіс відповідає статусом помилки.

## Що каже документація

Документація SDK показує, що `ZOHO.CRM.CONNECTION.invoke(name, data)` розв'язується з відповіддю, без її форми.

## Що перевірити

Тип `statusMessage`, значення `code` і форму відповіді, коли сервіс повертає помилку.

## У нашому коді

Емулятор загортає мок `CONNECTION.invoke` так само (ZO-23).
