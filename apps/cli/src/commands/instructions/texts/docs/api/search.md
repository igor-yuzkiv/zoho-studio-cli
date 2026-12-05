# docs:api:search

Finds operations whose id, method, path, scopes or summary hold every given word, across the
installed specs or one service. Prints up to 10, the best match first, a line each:

```text
workdrive  Create_Folder  POST /api/v1/files  [WorkDrive.files.CREATE]  — Create Folder — Creates a new folder in the specified parent folder.
```

- **Writes to Zoho:** no. **Writes locally:** the index cache. **Needs login:** no.

## When to use

Before calling a Zoho API from a function, a widget or a script: find the operation, then read it
with `docs:api:show <operationId>`. Words are matched as parts of words, case aside; use English
words of Zoho's naming (`create folder`, `upload file`, `invoice`). `--service <name>` narrows the
search; `--json` prints the operations as JSON.

## Side effects

- The first search of a service builds its index (under a second for all five services); later
  searches read it until a spec file changes.
- A service that is not installed stops the search with the command that installs it.
