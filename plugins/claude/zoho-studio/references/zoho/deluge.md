# Deluge functions

## Basics

- A CRM function has a category that decides its return type and where it can be called.
- HTTP calls go through `invokeurl` with a named connection; the `connection:` value is a string literal, not a variable. Connections and their scopes — [platform.md](platform.md).
- Records are read and written with the `zoho.crm.*` tasks; a write through the API runs workflow rules only when it asks for them (`trigger`).

## Sources

- context7 `/websites/zoho_deluge_help` — built-in functions, `zoho.crm.*` tasks, `invokeurl`.
- Without context7 — https://www.zoho.com/deluge/llms.txt, the index of these pages as Markdown ([llms-txt.md](llms-txt.md)); the pages themselves — https://www.zoho.com/deluge/help/.
