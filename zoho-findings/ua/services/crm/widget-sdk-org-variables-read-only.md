---
title: SDK 1.5 читає змінні організації, але не вміє їх записувати
service: crm
type: limitation
status: current
observed: 2026-11-28
checked: 2026-12-11
source: ZO-TL-2, читання `lib/ZohoCrmHelper.js` на тегу `1.5`; віджет, якому треба було створити змінну
---

# SDK 1.5 читає змінні організації, але не вміє їх записувати

## Що відбувається

У SDK є `ZOHO.CRM.API.getOrgVariable(nameSpace)` (`ZohoCrmHelper.js:5005`) і немає методу, що створює чи оновлює змінну.

## Що каже документація

`getOrgVariable` задокументовано на https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_API#getOrgVariable (за довідкою плагіна `references/crm/widgets/embedded-sdk.md`; сторінка відкривається лише в браузері, тож тут її не перечитували). Методу запису змінних у SDK немає.

## Обхідний шлях

Записувати через REST API (`POST /crm/v8/settings/variables`), наприклад через `zrc` з відносним шляхом.

## У нашому коді

Поки нічого; правило є в довідці плагіна `references/crm/widgets/embedded-sdk.md`.
