# API specs

How Zoho's official OpenAPI specs are actually laid out, as read by `docs:api:*` and built by `bun run setup`.

## Each service records error codes in its own way

- **Observed:** 2026-12-05, reading the specs of CRM, Desk and WorkDrive while building the agent docs (ZS-69, ZS-79)
- **Spec says:** not documented; OpenAPI has no field for an error code
- **Actually:**
  - CRM puts the code into the `code` property of response example values;
  - WorkDrive names each response example after the code and puts the message into its `summary` (`R801: "Resource with same name exists"`);
  - Desk lists the codes as an `enum` on `errorCode` in a schema of the shared `Common.json`, reached through a `$ref` into another file.
- **In our code:** the operation card builder of `@zoho-studio/docs` reads all three shapes

## One endpoint is described by several operations

- **Observed:** 2026-12-05, WorkDrive and CRM specs (ZS-69)
- **Spec says:** not documented
- **Actually:** in WorkDrive `POST /api/v1/files` is `Create_Folder` in `folders.json`, without a `409`, and `Create_New_File` in `files_folders.json`, with `409` `R801`. The CRM spec has 712 unique `operationId` values on 573 unique method and path pairs.
- **In our code:** `docs:api:search` lists every operation, so both show up for the same path

## The Bigin and Recruit spec repositories are empty

- **Observed:** 2026-12-05, `github.com/zoho/bigin-oas` and `github.com/zoho/recruit-oas` through the public GitHub API (ZS-69)
- **Spec says:** not documented
- **Actually:** `bigin-oas` holds only a README; `recruit-oas` is an empty git repository
- **In our code:** neither is installed; the agent docs reference lists them as empty

## The Books and Inventory zip archives carry no version or date

- **Observed:** 2026-12-05, downloading `zoho.com/books/api/v3/openapi-all.zip` and `zoho.com/inventory/api/v1/openapi-all.zip` (ZS-69, ZS-78)
- **Spec says:** not documented
- **Actually:** the archives have no version or update date; whether the server answers with `ETag` or `Last-Modified` was not checked
- **In our code:** `bun run setup` downloads both archives on every run and replaces the folder only when the sha256 of the archive changed
