---
title: Метадані функції передаються текстовим полем, а не файлом
service: crm
type: docs-mismatch
status: current
observed: 2026-10-18
checked: 2026-12-11
source: ZS-79, sandbox-організація (EU), проби створення функції
code: packages/zoho-crm/src/entities/function/api/function-request.utils.ts
---

# Метадані функції передаються текстовим полем, а не файлом

## Що відбувається

`POST /settings/functions`, де `metadata` передано як файлову частину form-data, відповідає
`400 INVALID_REQUEST` ("unable to process your request…"). Те саме як звичайне текстове поле
відповідає `201`. Звичайне JSON-тіло з `_code` відповідає `400 REQUIRED_PARAM_MISSING` для
`metadata`. Код приймається і як файлова частина `.ds`, і як `_code` всередині метаданих.

Звіт прогону з файловою частиною перезаписано пізнішим прогоном, тож збереглися лише прогони з
текстовим полем.

## Що каже документація

`metadata` — обовʼязковий параметр form-data типу "text", але приклад запиту надсилає його як файл:
`-F "metadata=@function.json;type=application/json"` (create-function, Sample Request). У локальній
специфікації `functions.yaml` `metadata` описано як JSON-рядок.

## У нашому коді

`buildFunctionForm` надсилає метадані текстовим полем, а код — файлом `.ds`.
