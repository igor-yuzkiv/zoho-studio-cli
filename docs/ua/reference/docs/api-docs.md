# Специфікації API

zoho-studio ставить на ваш комп'ютер офіційні OpenAPI-специфікації п'яти сервісів Zoho і будує з них довідку для агентів, щоб [`docs:api:search`](api-search.md) і [`docs:api:show`](api-show.md) відповідали за описом API від самої Zoho. На цій сторінці — що встановлюється, звідки береться і що відомо про специфікації інших сервісів.

## Встановлення й оновлення

`bun run setup` у клоні zoho-studio після встановлення CLI ставить специфікації і будує з них довідку для агентів. Щоб оновити, запустіть його ще раз; `--skip-docs` лишає довідку як є — для комп'ютера без мережі.

```text
→ Installing the agent docs into /home/you/.zoho-studio/references
  crm: spec installed, docs built
  desk: spec installed, docs built
  workdrive: spec installed, docs built
  books: spec installed, docs built
  inventory: spec installed, docs built
```

Для всіх п'яти сервісів крок займає близько 5 секунд уперше і близько 2 секунд, коли нічого не змінилось; другий запуск друкує `spec current, docs current`.

- **Git-специфікацію** клонують один раз лише з останнім комітом, далі оновлюють через `git pull --ff-only`.
- **Zip-специфікацію** завантажують при кожному запуску — близько 1 МБ на обидва архіви. Sha256 архіву зберігається поруч із розпакованими файлами. Інший архів замінює файли; новий архів спершу розпаковується поруч зі старими файлами, тож невдале розпакування лишає попередню специфікацію.
- **Довідку** сервісу перебудовують лише тоді, коли змінилися файли його специфікації або довідку збудувала інша версія її формату. У ній — кожна операція, готова до друку, близько 6,5 МБ на п'ять сервісів, тож [`docs:api:search`](api-search.md) і [`docs:api:show`](api-show.md) лише читають її.
- **Папку в іншому стані** — не git-клон чи файли, яких setup не розпаковував, — лишають як є, позначають `spec left-alone`, і довідки для неї немає.
- **Збій** одного сервісу не зупиняє ні інші, ні встановлення CLI. Setup називає сервіси, чия довідка не актуальна, і виходить з кодом `1`.

Специфікації лежать у `~/.zoho-studio/references/` або в `ZOHO_STUDIO_HOME`, якщо його задано; збудована довідка — поруч, у `.docs/api/`. Крокові потрібні `git` і `unzip`. Скіл плагіна `/zoho-studio:setup` запускає `bun run setup`.

## Встановлювані сервіси

| Сервіс | `--service` команд | Джерело | Папка |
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
