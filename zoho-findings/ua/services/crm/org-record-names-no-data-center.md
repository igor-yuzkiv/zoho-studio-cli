---
title: Запис організації не називає дата-центр
service: crm
type: limitation
status: current
observed: 2026-11-28
checked: 2026-12-11
source: EU sandbox-організація, `org.json`, збережений `z-crm:org:info`
code: apps/cli/src/commands/zoho-crm/status/status.utils.ts
---

# Запис організації не називає дата-центр

## Що відбувається

`GET /org` повертає `domain_name`, `alias`, `zgid`, `country_code`, `iso_code` та інше, але жодного
поля, що називає дата-центр; `api.baseUrl` проєкту (`https://www.zohoapis.eu`) — єдине місце, де
він видно.

## Що каже документація

Зі специфікацією не звіряли.

## У нашому коді

`z-crm:status` виводить дата-центр з `api.baseUrl` (`describeDataCenter` у `status.utils.ts`).
