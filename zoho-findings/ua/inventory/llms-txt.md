---
title: Індекси llms.txt від Zoho
type: inventory
checked: 2026-12-11
source: ZS-95
---

# Індекси llms.txt від Zoho

Zoho публікує файли `llms.txt` за розділами свого сайту. Це індекси сторінок документації у форматі Markdown (`.md`), які агентові читати легше, ніж HTML. Тут зібрано все, що знайшли 11 грудня 2026, і що з цього взято в плагін.

Перевірено запитами: відповідь 200, текст починається з `# `, і щонайменше одна-дві `.md`-сторінки з файлу відкриваються. Повноту файлів не перевіряли.

## Головне

Як поводяться самі файли — кореневий індекс неповний, дат немає, дзеркала дата-центрів однакові — записано знахідками в `services/shared/`.

- Корисних для розробника CRM-проєктів файлів небагато. Основні — **CRM developer** і **Deluge**. Решта стосується окремих інтеграцій.
- REST API більшості бізнес-сервісів (Books, Invoice, Inventory, Billing, Expense, Projects, WorkDrive, Analytics, Cliq) у llms.txt немає. Для них джерелом лишаються OpenAPI-специфікації (`docs:api`) або context7.

## Включено

У довідку плагіна `plugins/claude/zoho-studio/references/zoho/llms-txt.md`; skill `sources` веде туди, коли context7 недоступний.

| Сервіс | URL | Що покриває | Чому включити |
|---|---|---|---|
| CRM | https://www.zoho.com/crm/developer/llms.txt | 3548 рядків, плоский список `.md` без розділів. REST API v2–v8 (v8 — 388 сторінок), Client Script (18), COQL, Functions, Circuits, Signals, ZDK CLI, SDK різними мовами | Головне джерело для CRM. Агентові треба підказати фільтрувати за `/api/v8/`, бо файл дублює сторінки для старих версій |
| Deluge | https://www.zoho.com/deluge/llms.txt | 561 рядок: 226 вбудованих функцій, задачі `zoho.*` за сервісами, типи даних | Мова функцій CRM. Евал показав, що з цим файлом агент шукає вдвічі дешевше |
| Creator API v2.1 | https://www.zoho.com/creator/help/api/v2.1/llms.txt | 40 сторінок: записи, форми, звіти, метадані | Часта інтеграція CRM з Creator |
| Desk | https://www.zoho.com/desk/llms.txt | Маркетинг разом із розділом developers у `.md` | Часта інтеграція CRM з Desk. Для REST API Desk є й `docs:api` |
| Sign | https://www.zoho.com/sign/api/llms.txt | 82 рядки, довідник API | Інтеграція підпису документів із CRM |
| Recruit | https://www.zoho.com/recruit/developer-guide/llms.txt | 81 рядок, developer guide | Recruit побудований на платформі CRM |

## Відкладено

| Сервіс | URL | Що покриває |
|---|---|---|
| Catalyst | https://docs.catalyst.zoho.com/en/llms.txt | 3626 рядків: tutorials, SDK, API, CLI, serverless, signals; поруч `llms-full.txt` (12 МБ) |
| Bookings | https://www.zoho.com/bookings/llms.txt | Маркетинговий файл, у ньому 33 сторінки API v1 |
| Calendar | https://www.zoho.com/calendar/help/llms.txt | 89 сторінок API з 197 |

## Інші інтеграційні API

Не включено в довідку; лишаються тут на випадок, коли знадобляться.

| Сервіс | URL |
|---|---|
| People | https://www.zoho.com/people/api/llms.txt |
| Commerce | https://www.zoho.com/commerce/api/llms.txt |
| Contracts | https://www.zoho.com/contracts/api/llms.txt |
| Meeting | https://www.zoho.com/meeting/api-integration/llms.txt |
| Voice | https://www.zoho.com/voice/api/llms.txt |
| Vault | https://www.zoho.com/vault/api/llms.txt |
| Mail360 | https://www.zoho.com/mail360/help/llms.txt (64 сторінки API) |
| Mail | https://www.zoho.com/mail/help/llms.txt (довідка разом з API) |
| Workerly | https://www.zoho.com/workerly/llms.txt (23 сторінки developer guide) |
| Books, розширення | https://www.zoho.com/books/developer/llms.txt (розширення й widgets, без REST) |
| Cliq | https://www.zoho.com/cliq/help/llms.txt (обробники ботів і команд, без REST) |

## Знайдено, але не включено

| Файл | Чому ні |
|---|---|
| Bigin developer — https://www.zoho.com/bigin/developer/llms.txt | Зламаний: `.md`-сторінки відповідають 404 (перевірено 10 сторінок) |
| Creator API v2, JS API v1/v2, help, newhelp | Застаріла версія або віджети Creator, а не CRM |
| CRM product, CRM resources, Creator, Flow, MCP, Marketplace | Маркетинг, курси, блог |
| Billing = Subscriptions, Invoice, Inventory, Payroll, help-файли People/Sign/Commerce/Voice | Посібник користувача, без API для розробника |
| Books за регіонами (`/us/`, `/in/`, `/es-mx/books/help`) | Довідка для користувачів |
| help.zoho.com/portal/llms.txt | Загальний довідковий центр |
| Корінь — https://www.zoho.com/llms.txt | Сам по собі нічого не пояснює: короткий опис Zoho і 127 посилань на інші llms.txt, з них 21 для розробника, 11 довідкових, 95 маркетингових. Як каталог неповний: щонайменше 15 робочих файлів у ньому немає, зокрема Bigin developer і Catalyst docs. Таблиця вище корисніша за нього |
| Решта 95 маркетингових файлів кореневого індексу | Огляди продуктів, кейси, шаблони, вебінари |

## Не знайдено

- **CRM widget JS SDK** (`ZOHO.embeddedApp`, `ZOHO.CRM.*`). У CRM llms.txt є лише 5 вступних сторінок про widgets. Довідника методів немає.
- **Kiosk** — жодної сторінки.
- **OAuth, data centers, api-console** — окремого файлу немає. Сторінки про OAuth є лише всередині CRM API.
- **REST API:** Books, Invoice, Inventory, Billing, Expense, Checkout, Projects, Sprints, WorkDrive, Analytics, Campaigns, Marketing Automation, SalesIQ, Survey, Writer, Sheet, Social, FSM.
- **Sigma, Flow для розробників, технічна документація MCP.**
- **`llms-full.txt`** є лише в Catalyst. На CRM, Deluge і Creator його немає, тож кожну сторінку треба відкривати окремо.

Перелік перевірених адрес, що відповіли 404, — у вкладеннях задачі ZS-95 (звіти пошуку).

## context7

Бібліотеки context7 для Zoho покривають ту саму документацію: `/websites/zoho_deluge_help`, `/websites/zoho_crm_developer`, `/websites/zoho_crm_developer_api_v8`, `/websites/zoho_creator_help`, `/websites/help_zoho_portal_en_kb_crm`. Як свіжо їх переіндексовано, не перевіряли.

У skill `sources` агент іде спершу в context7, а без нього — в `llms.txt` розділу.
