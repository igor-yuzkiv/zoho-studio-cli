---
title: Робочі payload-и для кожного підтримуваного типу поля
service: crm
type: undocumented
status: current
observed: 2026-10-13
checked: 2026-12-11
source: ZS-59, sandbox-організація, проба
code: packages/zoho-crm/src/migrations/definition/fields
---

# Робочі payload-и для кожного підтримуваного типу поля

## Що відбувається

Усі 17 типів створилися одним запитом з такими властивостями, специфічними для типу:

- text, phone — `length`;
- textarea — `textarea.type` (`small`, `large`, `rich_text`);
- integer, bigint — `length`;
- double — `length`, `decimal_place`;
- percent — `decimal_place`;
- currency — `decimal_place` плюс `currency.{rounding_option, precision}`;
- picklist, multiselectpicklist — `pick_list_values` з `{display_value, actual_value}`;
- lookup — `lookup.{display_label, module.api_name}`;
- email, website, date, datetime, boolean, userlookup — нічого.

## У нашому коді

`toPayload` кожного типу в `migrations/definition/fields/<type>/<type>.field.ts`;
`tests/zoho-crm/migrations/definition/field-schema.builder.spec.ts` перевіряє саме ці payload-и.
