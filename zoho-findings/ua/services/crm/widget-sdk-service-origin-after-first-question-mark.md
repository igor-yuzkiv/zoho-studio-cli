---
title: SDK віджетів читає serviceOrigin з усього після першого «?», разом із hash
service: crm
type: undocumented
status: current
observed: 2026-11-24
checked: 2026-12-11
source: ZS-83, Vite-віджет з hash-роутером в емуляторі
code: packages/zoho-crm/src/entities/widget/widget.utils.ts
---

# SDK віджетів читає serviceOrigin з усього після першого «?», разом із hash

## Що відбувається

SDK 1.5 ділить `window.location.href` після першого `?` за `&`, не зважаючи на `#`. В адресі `http://host/app/?serviceOrigin=X#/routes/shifts` значенням стає `X#/routes/shifts`, жодне батьківське вікно під нього не підходить, `SET_CONTEXT` ігнорується, і посилання на батьківське вікно лишається порожнім. Тоді кожен виклик `ZOHO.CRM.*` падає з "Parentwindow reference not found".

**Припущення:** Zoho CRM дописує свої параметри в самий кінець адреси віджета, після hash, тому віджети з hash-роутером там працюють.

## Що каже документація

Не описано.

## У нашому коді

`widgetUrlWithServiceOrigin` дописує `serviceOrigin` у самий кінець адреси — через `?` або `&`, залежно від того, чи є вже `?` в адресі.
