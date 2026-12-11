---
title: Виклик zrc спершу питає в сторінки CRM її адресу
service: crm
type: undocumented
status: current
observed: 2026-11-29
checked: 2026-12-11
source: ZO-23, читання `lib/ZohoCrmHelper.js` на тегу `1.5`
code: packages/zoho-crm/src/entities/widget/emulator/widget-session.service.ts
---

# Виклик zrc спершу питає в сторінки CRM її адресу

## Що відбувається

Перед запитом `zrc` SDK надсилає `{ category: 'GET_PARENT_URL' }` і розв'язує відносний шлях відносно origin адреси, яку отримує у відповідь (`ZohoCrmHelper.js:5990`). Сам запит іде як `{ category: 'ZRC_REQUEST', url, options, requestConfig }` з абсолютним `url` і розв'язується з `{ status, headers, data }` (`ZrcResponse`).

## Що каже документація

Не описано.

## У нашому коді

Емулятор відповідає на `GET_PARENT_URL` значенням `crmUrl` сценарію або `https://crm.zoho.com/crm/`.
