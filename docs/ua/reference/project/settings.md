# Налаштування

Проєкт зберігає все потрібне в **одному файлі**: `.zoho-studio/settings.json`. Його читає кожна
команда, а створює [`zoho-studio init`](init.md).

**Файл не містить секретів.** Секрети клієнтів і токени зберігаються поза проєктом, у
`~/.zoho-studio` — див. [`zoho-studio login`](login.md). Проте `init` кладе поруч із
файлом `.gitignore`, який не пускає його й `org.json` у git, і записує файл із `chmod 0600`.

## Файл

```json
{
    "auth": {
        "baseUrl": "https://accounts.zoho.com",
        "scopes": [
            "ZohoCRM.settings.modules.READ",
            "ZohoCRM.settings.fields.READ",
            "ZohoCRM.settings.workflow_rules.READ",
            "ZohoCRM.settings.functions.READ",
            "ZohoCRM.org.READ",
            "ZohoCRM.settings.client_scripts.READ",
            "ZohoCRM.settings.static_resources.READ",
            "ZohoCRM.settings.transitions.READ",
            "…"
        ]
    },
    "api": {
        "baseUrl": "https://www.zohoapis.com",
        "version": "v8"
    },
    "logs": {
        "file": "logs/zoho-studio-cli.log"
    },
    "presets": {
        "pull-crm": ["z-crm:org:info", "z-crm:modules:pull", "…"]
    },
    "zohoCrm": {
        "functions": {
            "changelogTemplate": "Deployed {date}",
            "naming": {
                "enabled": true,
                "vendor": "",
                "categoryPrefixes": {
                    "Button": "btn",
                    "Automation": "wf",
                    "Schedule": "sh",
                    "Related List": "rl",
                    "Standalone": "sa",
                    "Signals": "sig",
                    "Validation Rule": "vr"
                }
            }
        }
    }
}
```

**Куди потрапляють завантажені файли, не налаштовується.** Кожен артефакт лягає в `data/` за
фіксованим шляхом — `data/zoho-crm/functions`, `data/zoho-crm/modules`, `data/zoho-crm/workflows`, — щоб CLI міг покладатися на цю структуру.
Усе дерево див. у [`zoho-studio init`](init.md).

Кожне значення у файлі — **ваше**: ви його заповнюєте, CLI лише читає.

`auth.baseUrl` і `api.baseUrl` визначають дата-центр Zoho. Типово це дата-центр США; для облікового
запису в іншому регіоні обидва значення треба змінити на домен цього регіону — для Європи
`https://accounts.zoho.eu` і `https://www.zohoapis.eu`; так само `.in`, `.com.au`, `.jp`, `.ca`, `.com.cn`.

`logs.file` — куди кожна команда пише свій лог, відносно кореня проєкту; його папка створюється з
першим записаним рядком. Типове значення — `logs/zoho-studio-cli.log`, а папка `logs/`, яку
створює `init`, містить `.gitignore`, що не пускає `*.log` у git. Якщо вказати інше місце, це вже
не діє — додайте новий шлях до свого `.gitignore` самі.

`auth.scopes` — список дозволів, які [`zoho-studio login`](login.md) запитує в Zoho; той
самий список з'являється на екрані згоди. Скоротіть його до того, чим справді користуєтеся: дозвіл,
якого CLI ніколи не отримав, він не зможе непомітно використати. Zoho фіксує дозволи в момент
згоди, тож проєкт, авторизований до того, як додали дозволи для клієнтських скриптів, статичних
ресурсів, layouts і переходів блупрінтів, має знову виконати `login`, перш ніж запрацюють їхні команди `z-crm:*:pull`.
`ZohoCRM.settings.ALL` не покриває `ZohoCRM.settings.transitions.READ`, потрібний для `z-crm:blueprints:pull`.

`presets` дає назви послідовностям команд для [`zoho-studio preset`](preset.md). Як і
будь-який інший розділ, він зливається з вбудованим за ключами, тож доданий вами пресет стає поруч
із `pull-crm`, а не замінює його.

`zohoCrm.functions.naming` визначає API-ім'я, яке пропонує [`zoho-studio z-crm:functions:make`](../crm-functions/make.md):
`<vendor>_<префікс категорії>_<модуль>_<призначення>`, наприклад `oz_wf_programs_refresh_pricing`.
Порожній `vendor` прибирає цей сегмент; категорія, якої немає в `categoryPrefixes`, пишеться повністю
в snake case; `enabled: false` змушує команду питати API-ім'я напряму. Вказуйте лише те, що
змінюєте, — `{ "vendor": "oz" }` зберігає типові префікси.

`zohoCrm.functions.changelogTemplate` — changelog, який надсилає [`zoho-studio z-crm:functions:deploy`](../crm-functions/deploy.md),
коли ви його не вказали; `{date}` стає датою deploy в UTC.

Кожен ключ необов'язковий. Усе, що ви пропустили, береться з вбудованих типових значень, тож
порожній об'єкт — це коректний проєкт. Ключ, який ви записали, **замінює** типове значення, а
не доповнює його — це стосується й списків, тож скорочений `auth.scopes`
лишається рівно таким коротким, яким ви його записали. Це також означає, що можна видалити ключ, щоб
повернутися до типового значення, замість того щоб шукати початкове.

Ключ, якого CLI не знає, зберігається й ігнорується.

## Як відбувається читання

`loadProjectSettings()` читає файл через [bunfig](https://github.com/stacksjs/bunfig) і глибоко
зливає його з типовими значеннями. `getProjectSettings()` обгортає її кешем, і саме її викликають
команди: вона піднімається від поточної папки до найближчого кореня проєкту й повертає і цей шлях,
і налаштування, тож команда працює з будь-якої підпапки й жодній команді не треба шукати проєкт
самій.

Три особливості, які варто знати, перш ніж на них покладатися:

- **Поза проєктом вона завершується помилкою.** `getProjectSettings()` кидає помилку з підказкою
  запустити `init`, коли жодна батьківська папка не містить файлу налаштувань. Лише низькорівнева
  `loadProjectSettings()` мовчки повертає типові значення для відсутнього файлу.
- **Змінні середовища ігноруються.** Інакше bunfig зіставляв би префікс `SETTINGS_*` із типовими
  значеннями, і випадковий `SETTINGS_API_BASEURL` у вашій оболонці непомітно замінив би значення,
  про яке файл проєкту навіть не згадує. Це вимкнено.
- **Прочитане кешується на весь час роботи процесу.** Один запуск читає налаштування з кількох
  місць і має бачити одну узгоджену картину, тож зміни, внесені ззовні під час роботи команди, не
  підхоплюються.

## Як відбувається запис

bunfig лише читає, тож `saveProjectSettings()` записує файл сама: серіалізує весь об'єкт у JSON,
за потреби створює папку, застосовує `chmod 0600` і оновлює кеш, щоб решта запуску бачила нові
значення.

Вона завжди записує **весь** об'єкт. Щоб змінити одне значення, прочитайте налаштування, змініть
поле й запишіть результат назад — не передавайте їй частковий об'єкт.

## Де лежить код

| Файл | Роль |
| --- | --- |
| `packages/core/src/config.ts` | Назви файлів і папок, спільні для всіх областей, і допоміжні функції для шляхів |
| `packages/zoho-crm/src/zoho-crm.config.ts` | Фіксовані назви папок артефактів CRM |
| `packages/core/src/settings/types.ts` | Форма `ProjectSettings` |
| `packages/core/src/settings/default.settings.ts` | Типові значення, з якими зливається кожне читання |
| `packages/core/src/settings/settings.loader.ts` | `loadProjectSettings()`, `findProjectPath()` |
| `packages/core/src/settings/settings.store.ts` | `getProjectSettings()`, `saveProjectSettings()`, кеш |

`saveProjectSettings()` отримує шлях до проєкту явно — `init` записує найперший файл налаштувань,
коли ще немає проєкту, який можна було б знайти.
