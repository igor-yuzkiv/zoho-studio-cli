# docs:api

Look up operations of Zoho APIs in the OpenAPI specs installed on this machine, instead of Zoho's
web pages: which operation does a thing, what it takes, what it answers, which OAuth scope it needs.

- Services: `crm`, `desk`, `workdrive`, `books`, `inventory`. `bun run setup` in the zoho-studio
  clone installs their specs into `~/.zoho-studio/references/` and builds the agent docs the
  commands read. A service outside the list has no spec here — use Zoho's documentation.
- Two steps: `docs:api:search <words>` finds the operation id, `docs:api:show <id>` prints the
  operation.
- **Writes to Zoho:** no. **Writes locally:** no; the commands only read the built docs.
  **Needs login:** no; works outside a project.

A spec says what Zoho documents, not always how Zoho behaves: check the project's `findings/` for
the operation before relying on a status or an error code.
