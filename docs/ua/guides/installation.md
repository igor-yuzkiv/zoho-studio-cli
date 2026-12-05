# Встановлення

CLI збирається з його репозиторію на вашій машині; готових бінарників немає. Встановлюється на macOS і Linux; Windows не підтримується. Потрібні [Bun](https://bun.sh) 1.3 або новіший і git.

English version: [en](../../en/guides/installation.md)

## Встановити

```bash
git clone <this repository> zoho-studio-cli
cd zoho-studio-cli
bun run setup
```

`bun run setup` встановлює залежності, збирає `dist/zoho-studio` із вбудованим вебзастосунком, створює посилання `~/.local/bin/zoho-studio` і реєструє пакети фреймворку на цій машині, щоб скрипти й міграції проєкту, створеного [`zoho-studio init`](../reference/project/init.md), могли імпортувати їх за назвою. Наприкінці друкує встановлену версію:

```text
zoho-studio 1.0.1 is installed.
```

Якщо `~/.local/bin` немає у вашому `PATH`, setup повідомляє про це і друкує рядок, який треба додати для вашої оболонки (zsh, bash або fish); сам файли оболонки не змінює. У багатьох системах Linux папка потрапляє в `PATH` під час наступного входу, щойно вона існує.

| Опція | Значення |
|---|---|
| `--bin-dir <path>` | Покласти посилання в іншу папку замість `~/.local/bin`. |
| `--force` | Замінити те, що вже лежить у `<bin-dir>/zoho-studio`, — посилання на інший клон або файл. |

Без `--force` setup зупиняється, якщо `<bin-dir>/zoho-studio` — щось інше, ніж посилання на цей клон, і каже, що там лежить.

## Перевірити результат

```bash
zoho-studio --version
zoho-studio --help
```

`--version` друкує встановлену версію, `--help` показує список команд. Якщо оболонка не знаходить `zoho-studio`, папки з посиланням немає у вашому `PATH`.

## Оновити

```bash
git pull
bun run setup
```

Setup ніколи не підтягує зміни сам: він збирає те, що зараз у клоні. Повторний запуск безпечний — посилання, яке вже вказує на цей клон, лишається як є.

## Специфікації API Zoho

```bash
bun run api-specs
```

`bun run api-specs` ставить OpenAPI-специфікації Zoho CRM, Desk, WorkDrive, Books та Inventory у `~/.zoho-studio/references/`, де [`zoho-studio docs:api:search`](../reference/api-docs/search.md) шукає операції їхніх API. Йому потрібні `git` і `unzip`, і він необов'язковий: решта CLI працює й без нього. Щоб оновити специфікації, запустіть його ще раз. Що він ставить і яких сервісів немає — у [Специфікаціях API](../reference/api-docs/specs.md).

## Далі

[Швидкий старт](quick-start.md) — від нуля до завантажених файлів за кілька хвилин.
