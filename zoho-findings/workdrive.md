# WorkDrive

## Creating a folder whose name already exists answered 201, not 409

- **Observed:** 2026-11-29, EU sandbox org, a widget creating a folder through
  `POST /workdrive/api/v1/files` twice with the same name and parent, in a test of a WorkDrive
  widget
- **Spec says:** `POST /api/v1/files` answers `200` on success and `409` with code `R801`
  ("Resource with same name exists") on a name conflict (`v1.0/files_folders.json` of
  `github.com/zoho/zohoworkdrive-oas`)
- **Actually:** both requests answered `201` — neither the documented `200` nor `409` — seen in the widget's diagnostic log
- **Assumed:** that two folders with the same name were created — the folder list was not checked;
  whether the API renames the second one instead
- **In our code:** nothing yet
