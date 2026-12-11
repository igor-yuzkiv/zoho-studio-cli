---
title: zrc з відносним шляхом /crm/ викликає CRM від імені користувача, без connection
service: crm
type: undocumented
status: needs-recheck
observed: 2026-11-28
checked: 2026-11-28
source: ZO-TL-2, EU sandbox-організація, створення змінної з віджета
code: packages/zoho-crm/src/entities/widget/emulator/widget-session.service.ts
---

# zrc з відносним шляхом /crm/ викликає CRM від імені користувача, без connection

## Що відбувається

Створення змінної через CRM-connection впало з `invalid oauth scope`, а `zrc.request({ path: '/crm/v8/settings/variables', … })` без `connection` спрацював. Відносний шлях, що починається з `/crm/`, іде на власний origin сторінки CRM з обліковими даними користувача, який увійшов, тож не потребує ні connection, ні scope в ньому; діють власні права користувача.

**Припущення:** з коду `zrc`, який CRM віддає client script (статичний ресурс `ZRC-1.0`): шляхи `/crm/` нижче `v7` відхиляються, а запит з `connection` іде через `/crm/v9/__tunnel` з цільовою адресою в `x-zohocrm-tunnel-url`. Припускаємо, що SDK віджетів поводиться так само.

## Що каже документація

`zrc` задокументовано на https://www.zohocrm.dev/explore/widgets/v1.5/zrc (за довідкою плагіна `references/crm/widgets/embedded-sdk.md`; сторінка відкривається лише в браузері, тож тут її не перечитували). Його JSDoc (`lib/ZohoCrmHelper.js` на тегу `1.5`, `@callback zrc.*`) не каже, як авторизується відносний шлях.

## Що перевірити

Що відносний шлях `/crm/` у віджеті справді обходиться без connection; що шлях нижче `v7` відхиляється; що запит з `connection` іде через `__tunnel`.

## У нашому коді

Емулятор відповідає на виклики `zrc` з ключів моків `ZRC.<method>` (ZO-23).
