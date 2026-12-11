---
title: Власне API-ім'я поля приймається при створенні
service: crm
type: docs-mismatch
status: current
observed: 2026-10-13
checked: 2026-12-11
source: ZS-59, sandbox-організація, проба
code: packages/zoho-crm/src/migrations/definition/fields/field-type.utils.ts
---

# Власне API-ім'я поля приймається при створенні

## Що відбувається

`POST /settings/fields` з `api_name: Probe_Code_Own` створив поле саме під цим іменем.

## Що каже документація

`api_name` є в блоках окремих типів, але не у властивостях елемента, які забороняють додаткові
властивості (fields.yaml:4041-4800).

## У нашому коді

`api_name` — необов'язкова опція builder-а для кожного типу (`apiNameSchema(...).optional()`).
