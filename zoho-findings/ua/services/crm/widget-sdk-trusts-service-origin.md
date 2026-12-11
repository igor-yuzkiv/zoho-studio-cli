---
title: SDK віджетів довіряє батьківському вікну з serviceOrigin, а не домену Zoho
service: crm
type: undocumented
status: current
observed: 2026-11-24
checked: 2026-12-11
source: ZS-83, читання `live.zwidgets.com/js-sdk/1.5/ZohoEmbededAppSDK.min.js`, запуск віджета в емуляторі під Playwright
code: packages/zoho-crm/src/entities/widget/emulator/widget-harness.page.ts
---

# SDK віджетів довіряє батьківському вікну з serviceOrigin, а не домену Zoho

## Що відбувається

JS SDK 1.5 читає `serviceOrigin` з query string власної сторінки і приймає повідомлення лише від `window.parent` з точно таким origin. Перевірки, що це домен Zoho, немає.

Рукостискання: коли виконується `ZOHO.embeddedApp.init()`, SDK надсилає `{ type: 'SDK.EVENT', eventName: 'REGISTER' }`; батьківське вікно відповідає `{ type: 'FRAMEWORK.EVENT', eventName: 'SET_CONTEXT', data: { uniqueID, connectors, model } }`, і це розв'язує `init()`. Будь-яка інша `FRAMEWORK.EVENT` (наприклад, `PageLoad`) викликає слухачів `on()` з її `data`.

## Що каже документація

Не описано; документація віджетів каже, що SDK працює лише всередині Zoho CRM.

## У нашому коді

Емулятор віджетів відкриває віджет з `serviceOrigin`, що вказує на сам емулятор, і грає роль батьківського вікна (`entities/widget/emulator`): відповідає на `REGISTER` через `SET_CONTEXT`, потім надсилає `PageLoad`.
