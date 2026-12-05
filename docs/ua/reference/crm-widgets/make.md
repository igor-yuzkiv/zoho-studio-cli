# `zoho-studio z-crm:widgets:make`

Створює `widgets/zoho-crm/<name>/` для віджета: його опис, сценарій, що відкриває один запис, файл моків, що відповідає на його читання, і тест Playwright — папку, яка одразу працює з [`z-crm:widgets:serve`](serve.md). Команда нічого не питає, тож її може викликати агент.

```bash
zoho-studio z-crm:widgets:make --name=deal-card --url=http://127.0.0.1:5000/app/widget.html
zoho-studio z-crm:widgets:make -n deal-card -u http://127.0.0.1:5000/ -l "Custom Button" -m Deals -r "npm run dev"
```

```text
Created widgets/zoho-crm/deal-card/widget.json
Created widgets/zoho-crm/deal-card/testing/scenarios/default.ts
Created widgets/zoho-crm/deal-card/testing/mocks/record.ts
Created widgets/zoho-crm/deal-card/testing/tests/deal-card.spec.ts
Created playwright.config.ts
```

## Опції

- `-n, --name <name>` — обов'язково, назва папки. Назву, для якої вже є `widget.json`, команда відхиляє.
- `-u, --url <url>` — обов'язково, http(s)-адреса, за якою працює віджет.
- `-l, --location <type>` — де Zoho CRM показує віджет: `Dashboard`, `Web Tab`, `Custom Button`,
  `Custom Related List`, `Wizard`, `Signal`, `Settings`, `Blueprint`.
- `-m, --module <api_name>` — модуль зразкового запису, за замовчуванням `Leads`.
- `-s, --source <path>` — де лежить код віджета, відносно папки віджета або абсолютним шляхом. Не вказуйте її, коли код лежить у `widgets/zoho-crm/<name>/src/`: ця папка — за замовчуванням.
- `-r, --run <command>` — shell-команда, що запускає віджет, зберігається як `run.command`; з нею емулятор сам запускає віджет (див. [`serve`](serve.md#запуск-віджета)).

## Що вона пише

- `widget.json` — адреса, локація, шлях до коду й команда запуску, коли їх задано, і `defaultScenario: "default"`.
- `testing/scenarios/default.ts` — `PageLoad` для запису `1000000000001` модуля, що використовує моки `record`.
- `testing/mocks/record.ts` — мок `API.getRecord`, що відповідає цим записом.
- `testing/tests/<name>.spec.ts` — відкриває віджет і зберігає скріншот.
- `playwright.config.ts` у корені проєкту — лише коли його ще немає: тести в `widgets/**/testing/tests/`, HTML-звіт у `widgets/.report/`, відео кожного тесту, що впав, у `test-results/` і `webServer`, що запускає `zoho-studio z-crm:widgets:serve --port=4610` і зупиняє його через `SIGTERM`, тож зупиняються й запущені ним віджети.

Вона не створює `src/`: покладіть туди код віджета або вкажіть на нього через `--source`.

Щоб запустити тест, один раз додайте Playwright у проєкт (`bun add -d @playwright/test`, `bunx playwright install chromium`) і виконайте `bunx playwright test`. Без `--run` спершу запустіть віджет.
