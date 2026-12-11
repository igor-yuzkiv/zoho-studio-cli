---
title: Виклики ZOHO.CRM.* віджета приходять одним типом повідомлення з категорією
service: crm
type: undocumented
status: current
observed: 2026-11-24
checked: 2026-12-11
source: ZS-83, код SDK 1.5, перевірено емулятором
code: packages/zoho-crm/src/entities/widget/widget.utils.ts
---

# Виклики ZOHO.CRM.* віджета приходять одним типом повідомлення з категорією

## Що відбувається

Кожен метод надсилає `{ type: 'SDK.EVENT', eventName: 'CRM_EVENT', promiseid, data }`, де `data.category` — `READ`, `CREATE`, `UPDATE`, `DELETE`, `SEARCH`, `QUERY`, `META`, `USER`, `CONFIG`, `UI`, `CONNECTOR` (також `HTTP.*`, як `nameSpace: 'wget.<verb>'`), `CRM_CONNECTION`, `FUNCTIONS_EXECUTE`, `ZRC_REQUEST`, … з полями, своїми для кожного методу.

`getRecord`, `getAllRecords` і `getRelatedRecords` усі надсилають `READ` лише з `APIData`; розрізнити їх можна за `RecordID` і `RelatedListAPIName`.

Батьківське вікно відповідає `{ type: 'FRAMEWORK.EVENT', eventName: 'EVENT_RESPONSE' | 'EVENT_RESPONSE_FAILURE', promiseid, data }`, і SDK розв'язує або відхиляє проміс методу з `data` без змін.

## Що каже документація

Не описано.

## У нашому коді

`resolveWidgetSdkCall` зіставляє повідомлення з назвою методу; моки відповідають тим значенням, яке отримує віджет.
