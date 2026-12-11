---
title: Дії переходів і ліміт на ids
service: crm
type: undocumented
status: needs-recheck
observed: 2026-12-07
checked: 2026-12-07
source: ZO-29, sandbox-організація, проба
code: packages/zoho-crm/src/entities/blueprint/api/get-blueprint-transitions.request.ts
---

# Дії переходів і ліміт на ids

## Що відбувається

Кожен перехід в організації мав `"actions": null`, тож форму справжніх дій не бачили. Жоден
blueprint не мав більше кількох переходів.

**Припущення:** 50 ids на запит приймається; blueprint містить до 301 переходу
(blueprints.yaml:12406-12415).

## Що каже документація

`actions` перелічує дії після переходу (blueprint_transitions.yaml:14398); ліміт на кількість `ids`
не задокументовано.

## Що перевірити в Zoho

Запит `transitions?ids=` з 50 ids (і більше, щоб знайти межу) та перехід із налаштованими діями,
щоб побачити форму `actions`.

## У нашому коді

Pull запитує переходи по 50 ids (`transitionIdsPerRequest`) і зберігає `actions` так, як їх
повертає Zoho.
