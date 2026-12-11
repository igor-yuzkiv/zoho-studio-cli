---
title: Запуск коду функції без збереження (actions/test)
service: crm
type: undocumented
status: current
observed: 2026-10-19
checked: 2026-12-11
source: sandbox-організація (EU); кнопка Run у браузері (DevTools), скрипт проєкту з OAuth-токеном, `z-crm:functions:run`
code: packages/zoho-crm/src/entities/function/api/run-function.request.ts
---

# Запуск коду функції без збереження (actions/test)

## Що відбувається

Редактор Deluge у Zoho має кнопку Run, що виконує код з редактора, збережений чи ні, і показує
результат і логи. API за нею не задокументовано й немає в списку підтримуваних API, але він приймає
OAuth-токен як будь-який інший ендпоінт. На ньому побудовано `z-crm:functions:run`.

`POST /crm/{version}/settings/functions/{name}/actions/test` працює на v7 — це те, що викликає
браузер — і на v8, з `Authorization: Zoho-oauthtoken …`. Жоден із власних заголовків браузера
(`x-zcsrf-token`, `x-crm-org`, cookies) не потрібен.

### Запит

```json
{
    "functions": [
        {
            "script": "string button.btn_test(String id)\n{\n\tinfo id;\n\treturn \"\";\n}",
            "arguments": { "id": "1123" }
        }
    ]
}
```

- `script` — увесь код, разом з оголошенням, як його тримає редактор.
- `arguments` — по одному запису на аргумент оголошення, за імʼям. Браузер надсилає значення
  текстом.

### Виконується надісланий код

Після редагування коду в `src/` без deploy `z-crm:functions:run --from src` показав логи й
результат зміненого коду: Zoho виконує `script` із запиту, а не збережену чи опубліковану версію,
і нічого не зберігає.

### Відповідь

`200` з одним записом у `functions` (бачили через кнопку Run у браузері):

```json
{
    "functions": [
        {
            "status": "success",
            "output": {
                "line_number": 11,
                "data_type": "string",
                "time": "2026-10-19T20:23:29.351+03:00",
                "value": "test"
            },
            "metrics": {
                "statements_executed": 7,
                "webhook": 0,
                "time_taken_in_ms": 6,
                "integration_task": 0,
                "send_mail": 0,
                "send_sms": 0
            },
            "logs": [
                {
                    "line_number": 3,
                    "function_name": "btn_test_zoho_studi_btn_2",
                    "data_type": "string",
                    "time": "2026-10-19T20:23:29.351+03:00",
                    "category": "info",
                    "value": "1"
                }
            ]
        }
    ]
}
```

- `output` — повернене значення, з його типом Deluge і рядком `return`.
- `logs` — по одному запису на кожен `info`, по порядку; map і list приходять текстом
  (`{"test":"13"}`, `1,2`).
- `metrics` — що спожив запуск, зокрема integration tasks, листи й SMS, які він надіслав.

## Що каже документація

Не задокументовано; `GET /__apis` не містить шляху `actions/test` ні для v7, ні для v8. У локальній
специфікації `functions.yaml` (v8.0) є лише `actions/publish`.

## Що ще не перевірено

- **Припущення:** шлях приймає API-імʼя. Бачили лише функції, у яких імʼя й API-імʼя однакові.
- **Припущення:** помилка компіляції приходить так само, як при створенні чи оновленні —
  `COMPILATION_ERROR` на верхньому рівні з `details.errors`, — тож команда повідомляє її так само.
  Ще не бачили.
- **Припущення:** скоупів, які проєкт має за замовчуванням, достатньо; який саме перевіряє
  ендпоінт — невідомо. Серед типових є `ZohoCRM.settings.ALL`.
- **Припущення:** функцію, якої ще немає в Zoho (ніколи не розгорнуту), так запустити не можна.
  Не пробували.

## У нашому коді

`runFunctionRequest` надсилає запит на налаштованій версії API; `z-crm:functions:run` надсилає код
із `src/` або `data/` як є, щоб зміну можна було спробувати до deploy, друкує відповідь як є й
завершується з кодом 1, коли `status` не `success`.
