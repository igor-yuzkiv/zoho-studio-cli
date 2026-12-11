---
title: API-імена функцій унікальні без урахування регістру й не змінюються
service: crm
type: undocumented
status: current
observed: 2026-10-18
checked: 2026-12-11
source: ZS-79, sandbox-організація (EU), проба
code: packages/zoho-crm/src/entities/function/services/scaffold-function.service.ts
---

# API-імена функцій унікальні без урахування регістру й не змінюються

## Що відбувається

Повторне створення `zs_probe_ping`, або як `ZS_PROBE_PING`, відповідає
`400 { "functions": [{ "code": "DUPLICATE_DATA", "message": "Api name duplicate" }] }`. Оновлення з
`api_name` відповідає `400 NOT_ALLOWED` "Api name update is not allowed", всередині `functions`.

## Що каже документація

Дублікати API-імен відповідають `DUPLICATE_DATA`; API-імʼя не можна оновити (update-function);
про регістр не сказано.

## У нашому коді

Нову функцію відхиляємо, коли існує папка джерела з тим самим API-імʼям у будь-якому регістрі
(`scaffold-function.service.ts`); запит оновлення (`update-function.request.ts`) ніколи не
надсилає `api_name`, `category` чи `runtime`; deploy пояснює `DUPLICATE_DATA` при створенні.
