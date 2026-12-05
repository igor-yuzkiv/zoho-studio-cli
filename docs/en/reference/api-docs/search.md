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

Each line holds the service, the operation id, the method and path, the scopes in brackets, and the summary. The id goes to [`docs:api:show`](show.md).

- **Matching.** An operation is found when its id, method, path, scopes and summary together hold every word, as a part of a word and case aside. Matches in the id rank first, then matches in the summary. The command prints at most 10 operations; this number is fixed.
- **Services.** The command searches the specs of `crm`, `desk`, `workdrive`, `books` and `inventory` that are installed; `--service <name>` (`-s`) narrows it to one. The specs are installed with `bun run api-specs` — see [API specs](specs.md).
- **`--json`** prints the operations as a JSON array with the same fields, plus the spec file each one comes from.

The first search of a service builds its index in `~/.zoho-studio/references/.index/`: under a second for all five services. Later searches read the index until a spec file changes. A service that is not installed stops the command with the line that installs it:

```text
The Zoho Books spec is not installed: run "bun run api-specs --service books" in the zoho-studio clone.
```

The command needs no project and no login.
