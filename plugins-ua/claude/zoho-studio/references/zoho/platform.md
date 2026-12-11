# Як влаштовані API Zoho

Що спільне для всіх сервісів Zoho, хоч би що їх викликало — Deluge-функція, віджет, Client Script чи скрипт проєкту, — і де кожен сервіс документує свій API. Деталі окремої операції завжди в документації того сервісу.

## Дата-центри й домени

Організація живе в одному дата-центрі (DC), і кожна адреса її сервісів містить домен цього DC. Виклик не в той DC падає з помилкою авторизації (`invalid oauth token`, `INVALID_TOKEN`), а не з «не знайдено».

| DC | Accounts (OAuth) |
|---|---|
| US | `accounts.zoho.com` |
| EU | `accounts.zoho.eu` |
| IN | `accounts.zoho.in` |
| AU | `accounts.zoho.com.au` |
| CN | `accounts.zoho.com.cn` |
| JP | `accounts.zoho.jp` |
| UK | `accounts.zoho.uk` |
| SA | `accounts.zoho.sa` |
| CA | `accounts.zohocloud.ca` |

Джерела: https://www.zoho.com/accounts/protocol/oauth/multi-dc.html, https://www.zoho.com/crm/developer/docs/api/v8/multi-dc.html.

API живуть на `www.zohoapis.<той самий суфікс>` — документація показує це для `com`, `eu`, `in` і `com.cn`. Відповідь на запит токена називає домен API в `api_domain`: користуйся ним, коли він є, а решту бери з документації сервісу, а не з шаблону.

Як дізнатися DC організації:

- у віджеті — його власна адреса: Zoho віддає віджети з `https://<id>.zappsusercontent.<dc>/…`, тож домен API — `www.zohoapis.<dc>`;
- інакше — домен, на якому людина відкриває Zoho CRM, або спитай її.

Адреса, яку будує код, бере DC з одного з цих джерел, ніколи не з константи: тоді той самий код працює в кожній організації.

## Скоупи OAuth

- Скоуп має вигляд `<Service>.<resource>.<operation>`: `ZohoCRM.modules.READ`, `ZohoCRM.settings.variables.CREATE`, `WorkDrive.files.ALL`. Кожен сервіс має свої; скоуп CRM нічого не дає у WorkDrive.
- Які скоупи потрібні операції — у її документації; для CRM — ще й https://www.zoho.com/crm/developer/docs/api/v8/scopes.html.
- Без потрібного скоупа відповідь — `OAUTH_SCOPE_MISMATCH` або `invalid oauth scope`.

## Конекшени

Конекшен — іменована збережена авторизація до одного сервісу, яку людина створює в інтерфейсі Zoho (https://help.zoho.com/portal/en/kb/crm/developer-guide/connections/articles/connections). Deluge, віджети й Client Script викликають інші сервіси через конекшени за назвою.

- Створює його і надає скоупи людина; агент цього не може. Скажи людині сервіс, скоупи й назву, яку чекає код.
- Один конекшен авторизує один сервіс: щоб викликати CRM і WorkDrive, потрібні два конекшени.
- Конекшен має лише скоупи, обрані при створенні. Перш ніж покладатися на нього для операції, перевір, що його скоупи її покривають; скоуп, який документація називає для операції, сам собою в конекшені не з'являється.

## Виклики з кожного середовища

| Середовище | CRM самої організації | Інші сервіси |
|---|---|---|
| Deluge-функція | задачі `zoho.crm.*` | задачі `zoho.<service>.*`, де вони є; `invokeurl` з `connection: "<name>"` ([invokeurl](https://www.zoho.com/deluge/help/webhook/invokeurl-api-task.html)) |
| Віджет (JS SDK) | `ZOHO.CRM.API.*`; `zrc` з відносним шляхом `/crm/v7+/…` — від імені користувача, без конекшена | `ZOHO.CRM.CONNECTION.invoke` або `zrc` з `connection` |
| Client Script | ZDK, `zrc` | `zrc` з `connection` |
| Скрипт поза Zoho | REST API CRM з токеном OAuth його скоупів | REST API сервісу з токеном його скоупів |

Методи SDK віджетів і як вони поводяться — в [embedded-sdk.md](../crm/widgets/embedded-sdk.md).

## Формати відповідей

- API сервісу Zoho, відмінного від CRM, відповідає у власному форматі (WorkDrive віддає помилки як JSON:API, масив `errors`); перш ніж розбирати відповідь, прочитай формат у документації сервісу.
- Сервіс може відповідати не так, як у документації. WorkDrive обидва рази відповів `201` на `POST /api/v1/files`, коли папку з тим самим іменем створювали в тій самій батьківській, хоча специфікація обіцяє `200` і `409` `R801` на конфлікт імен: перед створенням шукай елемент із таким іменем, а не покладайся на конфлікт.

## Сервіси

Порожня клітинка context7 означає, що бібліотеку там ще не знайдено; пошукай ще раз за назвою сервісу. Сервіси з індексом документації `llms.txt` — у [llms-txt.md](llms-txt.md). Останній стовпець каже, чи публікує Zoho специфікацію OpenAPI сервісу.

| Сервіс | Документація API | context7 | Специфікація OpenAPI |
|---|---|---|---|
| CRM | https://www.zoho.com/crm/developer/docs/ | `/websites/zoho_crm_developer_api_v8`; більше — у референсах CRM | опублікована |
| WorkDrive | https://workdrive.zoho.com/apidocs/v1/overview | — | опублікована |
| Books | https://www.zoho.com/books/api/v3/introduction/ | `/websites/zoho_books_api_v3` | опублікована |
| Inventory | https://www.zoho.com/inventory/api/v1/introduction/ | — | опублікована |
| Desk | https://desk.zoho.com/DeskAPIDocument | `/websites/desk_zoho_deskapidocument` | опублікована |
| Projects | https://projects.zoho.com/api-docs | `/websites/projects_zoho_api-docs` | не знайдено |
| Creator | https://www.zoho.com/creator/help/api/v2.1/ | — | не знайдено |
| Analytics | https://www.zoho.com/analytics/api/v2/ | — | опублікована (github.com/zoho/analytics-oas) |
| People | https://www.zoho.com/people/api/overview.html | — | не знайдено |

Інші сервіси з опублікованою специфікацією: Mail, Vani, Show, Lens, Assist (`github.com/zoho/<name>-oas`), Invoice, Billing, Expense, Cliq (`openapi-all.zip` на сторінках API). У Bigin і Recruit репозиторії специфікацій порожні.

Сервісу тут немає — шукай у context7 за його назвою, потім його `llms.txt` ([llms-txt.md](llms-txt.md)) і сторінки для розробників чи API на його сайті. Його скоупи, домен на `zohoapis` і формат помилок — те, що треба знайти першим.
