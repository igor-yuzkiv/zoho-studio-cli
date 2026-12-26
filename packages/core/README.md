# @zoho-studio/core

The base of every zoho-studio package: the project, its settings, and the files under `data/`. It knows nothing about a particular Zoho product and sends no requests, so a script that only reads pulled artifacts needs nothing else.

## Entry points

- `getProjectSettings()` → `{ projectPath, settings }` — finds the project from the current folder up (the folder with `.zoho-studio/settings.json`) and reads its settings. Every script starts here.
- `resolveArtifactPath(projectPath, segments)` — the path of a pulled artifact under `data/`. The folder names come from the product package: `resolveArtifactPath(projectPath, [zohoCrmDirName, modulesDirName])` is `data/zoho-crm/modules`.
- `resolveSourcePath`, `resolveWorkspaceMigrationsPath` — `src/`, `migrations/`.
- `writeArtifactJson`, `writeArtifactText` — write under `data/` with the same formatting as the CLI's pulls.
- `resolveSingleArtifactFileName(projectPath, segments, { name, id })` — the file a pull of one record writes: the file that already holds this id, otherwise a new name by the usual rule. `assertSingleArtifactScope(options, 'module')` refuses `--id` together with a scope option.
- `createCommandLogger(name)` — a logger that writes to the day's file of `logs.file` in the project's settings. Log an error as `{ err: error }`: an HTTP error keeps its address, status and Zoho's answer, and loses its token and bodies.
- `listPullChangeRecords(projectPath)`, `readPullChangeRecord(projectPath, id)` — what each run pulled, from `logs/pulls/`, newest first: per group its status, errors, and what was added, changed and removed. `trackCliPullChanges` wraps a pull so it writes such a record, the way the CLI's pull commands do.
- `runInContext(createRunContext('cli', name), work)` — makes several pulls one run: their log lines share a `runId` and their `trackCliPullChanges` one record. Close it with `finishPullRun(run)`.

The full list is `src/index.ts` and the files it re-exports.

## Example: read pulled artifacts

```ts
import { readdir } from 'node:fs/promises'

import { getProjectSettings, resolveArtifactPath } from '@zoho-studio/core'
import { modulesDirName, zohoCrmDirName } from '@zoho-studio/zoho-crm'

const { projectPath } = await getProjectSettings()
const modules = await readdir(resolveArtifactPath(projectPath, [zohoCrmDirName, modulesDirName]))

console.log(modules)
```

Run a script from the project folder: `bun run scripts/<name>.ts`.
