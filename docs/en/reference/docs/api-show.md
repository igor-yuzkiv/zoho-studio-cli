# `zoho-studio docs:api:show`

Prints one operation of a Zoho API from the installed OpenAPI specs: what to send, which scopes it needs, and which answers and error codes to expect.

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

- **Parameters** list the name, where it goes (`query`, `path`, `header`) and whether it is required.
- **The body** goes two levels deep below its top fields, with required fields and allowed values. For the CRM the card ends with the path to Zoho's own markdown of the operation, which holds the full schemas.
- **Error codes** come from what the spec lists: codes in example answers (CRM), example names with their meaning (WorkDrive), the allowed values of the error code in a shared error schema (Desk). A spec can list codes Zoho never answers and miss codes it does; what Zoho really answers belongs in the project's `findings/`.
- **`--service <name>`** (`-s`) is needed when several services have an operation with the id: Books and Inventory share many, such as `create_invoice`. Without it the command stops and names the services.
- **`--json`** prints the operation as JSON.

An id that is not found stops the command and points to [`docs:api:search`](api-search.md). The command needs no project and no login.
