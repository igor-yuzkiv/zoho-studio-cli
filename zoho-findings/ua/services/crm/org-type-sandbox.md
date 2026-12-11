---
title: Sandbox має type `sandbox`; значення для production невідоме
service: crm
type: undocumented
status: current
observed: 2026-11-28
checked: 2026-12-11
source: EU sandbox-організація, збережений `org.json`
code: packages/zoho-crm/src/migrations/script/migration-script.utils.ts
---

# Sandbox має type `sandbox`; значення для production невідоме

## Що відбувається

Sandbox-організація має `"type": "sandbox"` і `"domain_name": "testigory"` — те саме ім'я, що в її
адресі CRM `https://crmsandbox.zoho.eu/crm/testigory/`.

**Припущення:** production-організація має якесь інше значення `type`; яке саме — не бачили.

## Що каже документація

Зі специфікацією не звіряли.

## Що перевірити в Zoho

`GET /org` у production-організації — значення `type`.

## У нашому коді

`z-crm:status` виводить `type` так, як його повертає Zoho; скрипт міграції
(`target.type === 'sandbox'`) та інструкції агентові вважають будь-яке інше значення production.
Тип `Organization.type` у `packages/zoho-crm/src/entities/organization/organization.types.ts`
посилається на цю знахідку.
