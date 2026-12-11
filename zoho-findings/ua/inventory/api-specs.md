---
title: Специфікації OpenAPI сервісів Zoho
type: inventory
checked: 2026-12-05
source: ZS-69, ZS-78, ZS-79
---

# Специфікації OpenAPI сервісів Zoho

Які сервіси Zoho публікують офіційну специфікацію OpenAPI і що з них використовує zoho-studio. Специфікації встановлює `bun run setup`, а `docs:api:search` і `docs:api:show` читають зібрану з них довідку; як це працює для користувача — `docs/ua/reference/docs/api-docs.md`.

## Включено

`bun run setup` встановлює специфікації п'яти сервісів: CRM (github.com/zoho/crm-oas), Desk (github.com/zoho/zohodesk-oas), WorkDrive (github.com/zoho/zohoworkdrive-oas), Books (https://www.zoho.com/books/api/v3/openapi-all.zip) і Inventory (https://www.zoho.com/inventory/api/v1/openapi-all.zip). Актуальний перелік — у таблиці «Встановлювані сервіси» тієї сторінки документації.

## Знайдено, але не встановлено

| Сервіс | Джерело | Формат | Версія API | Структура | Операцій, приблизно |
|---|---|---|---|---|---|
| Analytics | github.com/zoho/analytics-oas | JSON, OpenAPI 3.1.0 | v2 | згруповані файли та спільний `common/…json` | 203 |
| Mail | github.com/zoho/zohomail-oas | JSON, OpenAPI 3.1.0 | v1 | файл на ресурс | 183 |
| Vani | github.com/zoho/vani-oas | JSON, OpenAPI 3.1.0 | v1 | файл на ресурс і зведений `bundled/vani-api.json` | 173 |
| Show | github.com/zoho/zohoshow-oas | JSON, OpenAPI 3.1.0 | v1 | файл на ресурс і зведений `bundled/show-api.json` | 65 |
| Lens | github.com/zoho/zoholens-oas | YAML, OpenAPI 3.0.0 | v1 | файл на операцію | 23 |
| Assist | github.com/zoho/zohoassist-oas | YAML, OpenAPI 3.0.0 | v1 | файл на операцію | 16 |
| Invoice | https://www.zoho.com/invoice/api/v3/openapi-all.zip | YAML, OpenAPI 3.0.0 | v3 | файл на модуль | 268 |
| Billing | https://www.zoho.com/billing/api/v1/openapi-all.zip | YAML, OpenAPI 3.0.0 | v1 | файл на модуль | 277 |
| Expense | https://www.zoho.com/expense/api/v1/openapi-all.zip | YAML, OpenAPI 3.0.0 | v1 | файл на модуль | 147 |
| Cliq | https://www.zoho.com/cliq/help/restapi/v3/openapi-all.zip | YAML, OpenAPI 3.0.0 | v3 | файл на модуль | 220 |
| Writer | сторінки API на zoho.com/writer | невідомо | v1 | кнопка «Download Zoho Writer OpenAPI Document», прямого посилання на файл немає | — |

Кількість операцій порахована за `operationId` в тексті файлів, тож вона приблизна. Для zip-архівів перевірено список файлів і перший файл кожного архіву, а не якість самих специфікацій. Ліцензію мають лише Vani і Show (Apache-2.0); решта репозиторіїв і архівів її не вказують.

У Bigin і Recruit репозиторії специфікацій на GitHub порожні.

Для Projects, People, Creator, Sign, Campaigns, SalesIQ, FSM, Catalyst і Sheet офіційної специфікації не знайдено ні в GitHub-організації Zoho, ні на вхідних сторінках їхньої документації API.
