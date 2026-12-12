# `zoho-studio z-crm:widgets:pull`

Завантажує метадані всіх віджетів організації Zoho CRM у пласку папку `data/zoho-crm/widgets/` — по файлу JSON на віджет, так, як їх повертає Zoho. До них належать і власні віджети організації (`source: crm`), і віджети встановлених розширень (`source: extension`). Код віджета не завантажується.

```bash
zoho-studio z-crm:widgets:pull
```

```text
Pulling widgets |████████████████████| 16/16 | WorkDriveRelatedList
Widgets saved: 16
```

Команді потрібен проєкт, що пройшов [`zoho-studio login`](../project/login.md). Стандартні [налаштування](../project/settings.md) дають `ZohoCRM.settings.ALL`, і його для запиту досить; який вужчий scope підійде, невідомо.

Ці файли описують віджети, що є в CRM. Віджети, які ви розробляєте й тестуєте в проєкті, лежать у `src/zoho-crm/widgets/` ([`z-crm:widgets:make`](make.md)); pull їх не чіпає, і між ними немає зв'язку.

## Що з'являється на диску

```text
data/zoho-crm/widgets/
├── WorkDriveRelatedList.json
├── callture__Dialer.json
└── Click To Call.json
```

Кожен файл містить запис віджета так, як його повернув `GET /crm/v7/settings/widgets`, з відступом у чотири пробіли. Поля, які варто знати:

- `hosting` — `Internal` для віджета, завантаженого в Zoho, з версією пакета `version` і `file_name`; `External` для віджета, що працює з `base_url`.
- `type` — `webtab`, `related_list`, `custom_button`, `settings_widget`, `setup_page`, `telephony`, …
- `start_url`, `associated_places` (де віджет розміщено: `WEBTAB`, `RELATED_LIST`, … з id), `permissions`, `mobile_compatible`, `active`, `created_time`, `modified_time`.

Файли названо за `api_name`. У віджетів деяких розширень його немає, і тоді назва — за `name`. Коли два віджети претендують на одну назву файлу, другий отримує ще й свій `widgets_id` — `Dialer.1023338000007639021.json`. Віджети обробляються в сталому порядку — за цією назвою, потім за id, — тож кожен запуск називає їх однаково.

**Папка віддзеркалює останній pull.** Змінений файл переписується, а віджет, видалений у Zoho, переїжджає в `data/.removed/<date-time>/` — див. [Pull](../../guides/pulling.md). Запуск записується в `logs/pulls/`.

Опцій у команди немає.

## Чому v7

Ендпоінта немає в документації Zoho. Команда завжди звертається до версії API v7, хоч би яку `api.version` мав проєкт: v8 відповідає на той самий запит біднішою формою, без `start_url`, `version` і `associated_places`.

## Помилки

Коли список отримати не вдалося, команда зупиняється з помилкою Zoho і нічого не пише. Порожня відповідь не створює файлів і помилкою не є.

## Логи

`logs/zoho-studio-cli.log` записує початок запуску, кількість віджетів і кожну помилку зі стеком.
