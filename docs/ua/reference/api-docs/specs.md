# Специфікації API

zoho-studio ставить на ваш комп'ютер офіційні OpenAPI-специфікації п'яти сервісів Zoho, щоб [`docs:api:search`](search.md) і [`docs:api:show`](show.md) відповідали за описом API від самої Zoho. На цій сторінці — що встановлюється, звідки береться і що відомо про специфікації інших сервісів.

## Встановлення й оновлення

```bash
cd zoho-studio-cli          # клон zoho-studio
bun run api-specs           # усі сервіси
bun run api-specs --service workdrive
```

```text
Zoho API specs in /home/you/.zoho-studio/references
  crm: installed
  desk: installed
  workdrive: installed
  books: installed
  inventory: installed
```

Скрипт безпечно запускати повторно. Другий запуск оновлює, що змінилося, а для решти друкує `current`:

- **Git-специфікацію** клонують один раз лише з останнім комітом, далі оновлюють через `git pull --ff-only`.
- **Zip-специфікацію** завантажують при кожному запуску — близько 1 МБ на обидва архіви. Скрипт зберігає sha256 архіву поруч із розпакованими файлами. Інший архів замінює файли; новий архів спершу розпаковується поруч зі старими файлами, тож невдале розпакування лишає попередню специфікацію.
- **Папку в іншому стані** — не git-клон чи файли, яких скрипт не розпаковував, — лишають як є і позначають `left-alone`.
- **Збій** одного сервісу не зупиняє інші; якщо хоч один не вдався, скрипт виходить з кодом `1`.

Специфікації лежать у `~/.zoho-studio/references/` або в `ZOHO_STUDIO_HOME`, якщо його задано. Індекс пошуку — поруч, у `.index/`. Скіл плагіна `/zoho-studio:setup` запускає той самий скрипт.

## Встановлювані сервіси

| Сервіс | `--service` | Джерело | Папка |
|---|---|---|---|
| Zoho CRM | `crm` | github.com/zoho/crm-oas | `crm-oas` |
| Zoho Desk | `desk` | github.com/zoho/zohodesk-oas | `zohodesk-oas` |
| Zoho WorkDrive | `workdrive` | github.com/zoho/zohoworkdrive-oas | `zohoworkdrive-oas` |
| Zoho Books | `books` | https://www.zoho.com/books/api/v3/openapi-all.zip | `books-oas` |
| Zoho Inventory | `inventory` | https://www.zoho.com/inventory/api/v1/openapi-all.zip | `inventory-oas` |

## Сервіси, яких не встановлено

Ці сервіси публікують офіційну специфікацію, яку zoho-studio не ставить. Для них користуйтеся документацією сервісу:

- **На GitHub** (`github.com/zoho/<repository>`): Analytics (`analytics-oas`), Mail (`zohomail-oas`), Vani (`vani-oas`), Show (`zohoshow-oas`), Lens (`zoholens-oas`), Assist (`zohoassist-oas`).
- **Zip-архівом на сторінках API:** Invoice (`zoho.com/invoice/api/v3/openapi-all.zip`), Billing (`zoho.com/billing/api/v1/openapi-all.zip`), Expense (`zoho.com/expense/api/v1/openapi-all.zip`), Cliq (`zoho.com/cliq/help/restapi/v3/openapi-all.zip`).
- **Writer** має на сторінках API кнопку «Download Zoho Writer OpenAPI Document», але прямого посилання на файл немає.

У Bigin і Recruit репозиторії специфікацій на GitHub порожні.

Для Projects, People, Creator, Sign, Campaigns, SalesIQ, FSM, Catalyst і Sheet офіційної специфікації не знайдено ні в GitHub-організації Zoho, ні на вхідних сторінках їхньої документації API.

Стан перевірено 2026-12-05.
