---
title: До системних модулів не можна додати поля
service: crm
type: undocumented
status: needs-recheck
observed: 2026-11-29
checked: 2026-11-29
source: EU sandbox-організація, віджет створював поле в Attachments через `POST /crm/v8/settings/fields`, у тесті віджета WorkDrive
---

# До системних модулів не можна додати поля

## Що відбувається

Запит відповів `400 NOT_SUPPORTED` — "Field creation not supported for the given module".
Метадані Attachments мають `editable: false`, `show_as_tab: false` і `status: system_hidden`;
список модулів, відфільтрований за `editable`, `show_as_tab` і `status !== 'system_hidden'`, не
залишив жодного такого модуля.

**Припущення:** кожен модуль з `editable: false` відмовляє в нових полях; котрий із трьох прапорців
вирішальний, окремо не перевіряли.

## Що каже документація

`NOT_SUPPORTED` є серед помилок створення, з прикладом повідомлення "Field is already used"
(fields.yaml:6774-6782); які модулі приймають нові поля — не сказано.

## Що перевірити в Zoho

Створити поле в модулі з кожним із прапорців окремо (`editable: false`, `show_as_tab: false`,
`status: system_hidden`) і побачити, котрий дає `NOT_SUPPORTED`.

## У нашому коді

Поки нічого.
