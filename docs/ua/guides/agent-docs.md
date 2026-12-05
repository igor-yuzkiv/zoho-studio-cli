# Довідка для агентів

Довідка для агентів — документи про Zoho, які zoho-studio тримає на вашому комп'ютері, щоб ви й AI-агент шукали факти у власних джерелах Zoho, а не в інтернеті чи в пам'яті. Зараз у ній описи API п'яти сервісів Zoho: яка операція робить потрібне, що вона приймає, що відповідає і який OAuth scope їй потрібен.

## Навіщо

Агенту, який пише виклик API Zoho — з віджета, функції Deluge чи скрипта, — потрібні точний шлях, тіло, scope для конекшена і помилки, які треба обробити. Сторінки Zoho великі й часто рендеряться лише в браузері, тож агент витрачає на них багато кроків або відповідає з пам'яті. Довідка дає ті самі факти однією-двома короткими командами.

Факти беруться з офіційних OpenAPI-специфікацій, які публікує Zoho. Специфікація каже, що Zoho документує, а не завжди як Zoho поводиться: що Zoho відповідає насправді, записують у `findings/` проєкту.

## Що охоплено

| Сервіс | Назва в командах |
|---|---|
| Zoho CRM | `crm` |
| Zoho Desk | `desk` |
| Zoho WorkDrive | `workdrive` |
| Zoho Books | `books` |
| Zoho Inventory | `inventory` |

Інших сервісів немає: деякі публікують специфікацію, якої zoho-studio поки не ставить, деякі не мають її зовсім. [Специфікації API](../reference/docs/api-docs.md) перелічують їх і кажуть, де їхні специфікації.

## Встановити й оновити

Довідку ставить та сама команда, що й CLI:

```bash
cd zoho-studio-cli
bun run setup
```

Наприкінці setup завантажує специфікації в `~/.zoho-studio/references/` і будує з них дані, які читають команди. Потрібні мережа, `git` і `unzip`; уперше це займає близько 5 секунд:

```text
→ Installing the agent docs into /home/you/.zoho-studio/references
  crm: spec installed, docs built
  desk: spec installed, docs built
  …
```

Щоб оновити, запустіть `bun run setup` ще раз; сервіс, чия специфікація не змінилась, друкує `spec current, docs current`. На комп'ютері без мережі `bun run setup --skip-docs` ставить лише CLI.

## Знайти операцію

Два кроки: знайти операцію, потім прочитати її.

```bash
zoho-studio docs:api:search create folder
```

```text
workdrive  Create_Folder  POST /api/v1/files  [WorkDrive.files.CREATE]  — Create Folder — Creates a new folder in the specified parent folder.
workdrive  Create_Team_Folder  POST /api/v1/teamfolders  [WorkDrive.teamfolders.CREATE]  — Create Team Folder — …
```

Кожен рядок — сервіс, id операції, метод і шлях, scopes у дужках. Пишіть англійськими словами, як їх називає Zoho; `--service workdrive` звужує пошук до одного сервісу.

```bash
zoho-studio docs:api:show Create_Folder
```

```text
# POST /api/v1/files
workdrive · Create_Folder
Scopes: WorkDrive.files.CREATE

Body (application/vnd.api+json):
  - data (object)
    - type (string, required) one of files — …
    - attributes (object)

Responses:
  200 Successfully created folder
  400 Bad Request
      R002 Folder with same name exists
  …
```

У картці те, що потрібно для виклику: scopes для конекшена, параметри, тіло і коди помилок, які специфікація називає для кожної відповіді. Для CRM вона закінчується шляхом до markdown-опису операції від самої Zoho, з повними схемами. Обидві команди друкують JSON з `--json` і працюють поза проєктом і без входу.

## У браузері

[`zoho-studio browser`](browser.md) має вкладку **Docs** з тією самою довідкою: виберіть сервіс, знайдіть операцію і прочитайте її картку на сторінці.

## З AI-агентом

З [плагіном Claude Code](claude-code-plugin.md) ці команди не треба запускати самому: скіли `sources` і `crm-widget-develop` викликають їх, коли агенту потрібен факт про API, а `/zoho-studio:setup` ставить довідку. Питайте агента як завжди — «створи папку у WorkDrive з віджета», — і він назве знайдену операцію та scopes.

## Перевірити, що працює

```bash
zoho-studio docs:api:search folder --service workdrive
```

Команда друкує операції. «Agent docs for … are not built» означає, що setup їх ще не збудував або новіша zoho-studio змінила їхній формат: запустіть `bun run setup`.

Усі опції — у довіднику: [`docs:api:search`](../reference/docs/api-search.md), [`docs:api:show`](../reference/docs/api-show.md), [Специфікації API](../reference/docs/api-docs.md).
