# `zoho-studio docs:api:search`

Finds operations of Zoho APIs in the OpenAPI specs installed on this machine, so you or an agent learn which operation does a thing and which OAuth scope it needs without searching Zoho's web pages.

```bash
zoho-studio docs:api:search create folder                 # every installed service
zoho-studio docs:api:search upload file --service workdrive
zoho-studio docs:api:search invoice -s books --json
```

```text
workdrive  Create_Folder  POST /api/v1/files  [WorkDrive.files.CREATE]  — Create Folder — Creates a new folder in the specified parent folder.
workdrive  Create_Zip_File  POST /api/v1/createzip  [WorkDrive.files.READ]  — Create Multiple Files/Folders as ZIP — Compresses multiple files/folders into a ZIP file and saves it to the specified …
workdrive  Create_Team_Folder  POST /api/v1/teamfolders  [WorkDrive.teamfolders.CREATE]  — Create Team Folder — Creates a new team folder in the specified parent location.
```

Each line holds the service, the operation id, the method and path, the scopes in brackets, and the summary. The id goes to [`docs:api:show`](api-show.md).

- **Matching.** An operation is found when its id, method, path, scopes and summary together hold every word, as a part of a word and case aside. Matches in the id rank first, then matches in the summary. The command prints at most 10 operations; this number is fixed.
- **Services.** The command searches the agent docs of `crm`, `desk`, `workdrive`, `books` and `inventory` that `bun run setup` built; `--service <name>` (`-s`) narrows it to one — see [API specs](api-docs.md).
- **`--json`** prints the operations as a JSON array with the same fields, plus the spec file each one comes from.

The command only reads the data `bun run setup` built in `~/.zoho-studio/references/.docs/api/`; it parses no spec itself, so a search takes a fraction of a second. When the data of a service is missing, or was built by another version of zoho-studio, the command stops and names setup:

```text
Agent docs for Zoho Books are not built: run "bun run setup" in the zoho-studio clone.
```

The command needs no project and no login.
