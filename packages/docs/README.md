# @zoho-studio/docs

Agent docs on this machine: local documents an agent takes Zoho facts from instead of the web. Today they hold the OpenAPI specs of Zoho services — which services, where their specs come from, how setup installs them and builds the data, and how `zoho-studio docs:api:search` and `docs:api:show` read it. It sends no requests to Zoho's APIs.

## Entry points

- `apiDocsServices` — the services with agent docs: `crm`, `desk`, `workdrive`, `books`, `inventory`, each with its source (a git repository or a zip archive) and folder; `findApiDocsService(name)` — one of them.
- `resolveDocsPath()` — `~/.zoho-studio/references`, or under `ZOHO_STUDIO_HOME` when it is set.
- `updateApiDocs()` → `{ service, install, build?, detail? }[]` — what `bun run setup` runs: installs or updates each spec (`installApiSpec`), then builds its data (`buildApiDocs`) when the spec changed.
- `searchApiOperations(words, { service?, limit? })` — up to `limit` (10 by default) operations holding every word; `findApiOperations(operationId, { service? })` — the ready cards of the operations with this id: scopes, parameters, body, answers and error codes. Both only read the built data and throw "run bun run setup" when it is missing.
- `summarizeApiDocs()` → `{ name, title, built, operationCount }[]` — every service and whether its data is built; `listApiOperations(service)` — every operation of one service. The browser's Docs tab reads these.
- `formatApiOperationLine(entry)`, `formatApiOperationCard(card)` — the text the commands print.

The full list is `src/index.ts` and the files it re-exports.

## Example: the scopes of an operation

```ts
import { searchApiOperations } from '@zoho-studio/docs'

for (const operation of await searchApiOperations(['create', 'ticket'], { service: 'desk' })) {
    console.log(operation.operationId, operation.scopes)
}
```
