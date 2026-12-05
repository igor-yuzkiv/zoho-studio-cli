# @zoho-studio/zoho-api

The OpenAPI specs of Zoho services on this machine: which services zoho-studio knows, where their specs live, and how to install or update them. It sends no requests to Zoho's APIs.

## Entry points

- `apiSpecServices` — the services whose specs zoho-studio installs: `crm`, `desk`, `workdrive`, `books`, `inventory`, each with its source (a git repository or a zip archive) and folder.
- `findApiSpecService(name)` — one service by name.
- `resolveApiSpecsPath()` — `~/.zoho-studio/references`, or under `ZOHO_STUDIO_HOME` when it is set; `resolveApiSpecPath(service)` — the folder with the service's spec files.
- `installApiSpec(service)` → `{ service, status, detail? }` — clones or pulls a git spec, downloads and unpacks a zip spec when the archive changed; `status` is `installed`, `updated`, `current`, `left-alone` (the folder holds something else) or `failed`.

The full list is `src/index.ts` and the files it re-exports.

## Example: install the WorkDrive spec

```ts
import { findApiSpecService, installApiSpec } from '@zoho-studio/zoho-api'

console.log(await installApiSpec(findApiSpecService('workdrive')!))
```

The clone of zoho-studio does the same for every service with `bun run api-specs`.
