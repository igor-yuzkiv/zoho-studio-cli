# `zoho-studio docs:api:show`

Друкує одну операцію API Zoho зі встановлених OpenAPI-специфікацій: що надіслати, які scopes потрібні і яких відповідей та кодів помилок чекати.

```bash
zoho-studio docs:api:show Create_Folder
zoho-studio docs:api:show create_invoice --service books
zoho-studio docs:api:show createFields --json
```

```text
# POST /api/v1/files
workdrive · Create_Folder
Scopes: WorkDrive.files.CREATE

Creates a new folder in the specified parent folder.

Body (application/vnd.api+json):
  - data (object)
    - type (string, required) one of files — The JSON:API resource type. Always "files".
    - attributes (object)
      - name (string) — The name of the new folder to be created. …
      - parent_id (string) — The unique ID of the destination folder/team folder.

Responses:
  200 Successfully created folder
  400 Bad Request
      R002 Folder with same name exists
      R023 Invalid name
  403 Forbidden
      R008 Insufficient permissions
      F7004 Invalid OAuth scope
  …
```

- **Параметри** — назва, де передається (`query`, `path`, `header`) і чи обов'язковий.
- **Тіло** — на два рівні глибше за верхні поля, з обов'язковими полями і дозволеними значеннями. Для CRM картка закінчується шляхом до markdown-опису операції від самої Zoho, де є повні схеми.
- **Коди помилок** беруться з того, що перелічує специфікація: коди в прикладах відповідей (CRM), назви прикладів з поясненням (WorkDrive), дозволені значення коду помилки в спільній схемі (Desk). Специфікація може назвати коди, яких Zoho не відповідає, і пропустити ті, що відповідає; як Zoho відповідає насправді, записують у `findings/` проєкту.
- **`--service <name>`** (`-s`) потрібен, коли операція з таким id є в кількох сервісах: у Books та Inventory їх багато, наприклад `create_invoice`. Без нього команда зупиняється і називає сервіси.
- **`--json`** друкує операцію як JSON.

Якщо id не знайдено, команда зупиняється і відсилає до [`docs:api:search`](api-search.md). Команді не потрібні ні проєкт, ні вхід.
