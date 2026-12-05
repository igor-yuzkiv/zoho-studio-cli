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
- **Папку в іншому стані** — не git-клон, клон іншого репозиторію, ніж джерело в таблиці нижче, чи файли, яких setup не розпаковував, — лишають як є, позначають `spec left-alone`, і довідки для неї немає.
- **Специфікація без операцій** — наприклад, Zoho перейменував теку версії — дає збій збирання, а попередня довідка сервісу лишається.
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

Стан перевірено 2026-12-05.
