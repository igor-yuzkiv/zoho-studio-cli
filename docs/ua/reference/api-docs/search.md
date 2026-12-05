# `zoho-studio docs:api:search`

Шукає операції API Zoho в OpenAPI-специфікаціях, встановлених на цьому комп'ютері, — щоб ви чи агент дізналися, яка операція робить потрібне і який OAuth scope їй треба, не шукаючи по сторінках Zoho.

```bash
zoho-studio docs:api:search create folder                 # усі встановлені сервіси
zoho-studio docs:api:search upload file --service workdrive
zoho-studio docs:api:search invoice -s books --json
```

```text
workdrive  Create_Folder  POST /api/v1/files  [WorkDrive.files.CREATE]  — Create Folder — Creates a new folder in the specified parent folder.
workdrive  Create_Zip_File  POST /api/v1/createzip  [WorkDrive.files.READ]  — Create Multiple Files/Folders as ZIP — Compresses multiple files/folders into a ZIP file and saves it to the specified …
workdrive  Create_Team_Folder  POST /api/v1/teamfolders  [WorkDrive.teamfolders.CREATE]  — Create Team Folder — Creates a new team folder in the specified parent location.
```

Кожен рядок — сервіс, id операції, метод і шлях, scopes у дужках і короткий опис. Id передають у [`docs:api:show`](show.md).

- **Збіг.** Операцію знайдено, коли її id, метод, шлях, scopes і опис разом містять кожне слово — як частину слова, без огляду на регістр. Вище стоять збіги в id, за ними — збіги в описі. Команда друкує щонайбільше 10 операцій; це число фіксоване.
- **Сервіси.** Команда шукає у встановлених специфікаціях `crm`, `desk`, `workdrive`, `books` і `inventory`; `--service <name>` (`-s`) звужує пошук до одного. Специфікації ставить `bun run api-specs` — див. [Специфікації API](specs.md).
- **`--json`** друкує операції масивом JSON з тими самими полями та файлом специфікації, з якого кожна взята.

Перший пошук у сервісі будує його індекс у `~/.zoho-studio/references/.index/`: менше секунди на всі п'ять сервісів. Далі пошук читає індекс, доки не зміниться файл специфікації. Якщо сервіс не встановлено, команда зупиняється і називає рядок, що його встановлює:

```text
The Zoho Books spec is not installed: run "bun run api-specs --service books" in the zoho-studio clone.
```

Команді не потрібні ні проєкт, ні вхід.
