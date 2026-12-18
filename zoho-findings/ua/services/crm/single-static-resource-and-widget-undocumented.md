---
title: Запити одного static resource і одного віджета не задокументовано
service: crm
type: undocumented
status: current
observed: 2026-12-18
checked: 2026-12-18
source: ZS-105, тестова організація, GET-проба
---

# Запити одного static resource і одного віджета не задокументовано

## Що відбувається

`GET /settings/static_resources/{id}` і `GET /settings/widgets/{id}` відповідають 200 з одним
записом. Віджет — і на v8, і на v7, у тій самій формі, що й список
(див. `widgets-list-undocumented.md`).

## Що каже документація

У специфікаціях API v8 цих запитів немає.

## У нашому коді

Не використовуємо: `--id` для static resources і віджетів бере запис зі списку, як повний pull, щоб
форма файлу не залежала від режиму і код не спирався на недокументований запит.
