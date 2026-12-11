---
title: Мітки модуля з пробілами та API-ім'я з підкресленнями приймаються
service: crm
type: docs-mismatch
status: current
observed: 2026-10-13
checked: 2026-12-11
source: ZS-59, sandbox-організація, проба
code: packages/zoho-crm/src/migrations/definition/migration-definition.schemas.ts
---

# Мітки модуля з пробілами та API-ім'я з підкресленнями приймаються

## Що відбувається

`POST /settings/modules` створив `api_name: ZS_Probe` з мітками `ZS Probe` / `ZS Probes`.

## Що каже документація

`singular_label`, `plural_label` і `api_name` відповідають `^[a-zA-Z0-9]+$`, тоді як опис дозволяє
пробіли (modules.yaml:1250-1445).

## У нашому коді

Мітки модуля перевіряються лише на довжину (до 50 символів); API-ім'я дозволяє поодинокі
підкреслення (`apiNamePattern` у `fields/field-type.utils.ts`).
