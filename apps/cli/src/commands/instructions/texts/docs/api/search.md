# docs:api:search

Finds operations whose id, method, path, scopes or summary hold every given word, across the
installed specs or one service. Prints up to 10, the best match first, a line each:

```text
workdrive  Create_Folder  POST /api/v1/files  [WorkDrive.files.CREATE]  — Create Folder — Creates a new folder in the specified parent folder.
```

- **Writes to Zoho:** no. **Writes locally:** no. **Needs login:** no.

## When to use

Before calling a Zoho API from a function, a widget or a script: find the operation, then read it
with `docs:api:show <operationId>`. Words are matched as parts of words, case aside; use English
words of Zoho's naming (`create folder`, `upload file`, `invoice`). `--service <name>` narrows the
search; `--json` prints the operations as JSON.

## Side effects

- Reads only the docs `bun run setup` built; a spec changed after that is seen after the next setup.
- A service whose docs are missing or outdated stops the search with "run bun run setup".
