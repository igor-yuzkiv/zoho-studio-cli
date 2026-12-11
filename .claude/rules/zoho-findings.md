# Rule: Zoho findings

Zoho's documentation and OpenAPI specs are often incomplete or wrong. What we learn about Zoho is
kept in `zoho-findings/`, so the next task starts from it instead of rediscovering it. The folder
holds two kinds of records:

- **findings** — how a Zoho service really behaves: undocumented behavior, bugs, limits, a
  mismatch with the docs, and the workaround;
- **inventories** — surveys of sources about Zoho: what exists, what we use and what we did not
  find (the OpenAPI specs, the `llms.txt` indexes).

Records are written in Ukrainian, under `zoho-findings/ua/`; `ua/` leaves room for a translation
later. File and folder names are English kebab-case, because code comments point at the paths.

## When to record a finding

When observed behavior differs from the spec or the docs, fills a gap they leave, or constrains our
code: a rejected payload, an undocumented limit, an error code, a value Zoho adds on its own, a
spec typo we rely on being a typo. Record it in the same change as the code that depends on it.

Before relying on the spec for something a finding covers, read the finding: it wins over the spec
until a newer observation says otherwise. When a later observation contradicts a finding, update
that finding and its `checked` date instead of adding a second one.

## Where

```text
zoho-findings/ua/
  services/
    README.md            the list of service folders
    <service>/           crm, deluge, creator, workdrive, …; shared — what several services share
      README.md          one line per finding: the file and what it says
      <finding>.md
  inventory/
    README.md            one line per inventory
    <inventory>.md
```

A service folder appears with the service's first finding. Every new or removed record updates the
`README.md` of its folder, so an agent can read the index instead of every file.

## A finding

The frontmatter is required and the same in every finding, so a script or an agent can filter
findings without reading them. The body is prose under sections; only «Що відбувається» is
required, the others are written when there is something to say, and a finding may add its own.

```markdown
---
title: Static text tooltip на полях дати відхиляється
service: crm
type: docs-mismatch
status: current
observed: 2026-10-13
checked: 2026-10-13
source: ZS-66, sandbox-організація, `bun run migrate`
code: packages/zoho-crm/src/migrations/definition/fields/field-type.types.ts
---

# Static text tooltip на полях дати відхиляється

## Що відбувається

`POST /settings/fields` з `tooltip.name: static_text` на полі типу date відповідає
`DEPENDENT_MISMATCH` — "Invalid tooltip type static_text for data type date".

## Що каже документація

`tooltip.name` — `static_text` або `info_icon` для будь-якого поля (fields.yaml:4105).

## Обхідний шлях

`info_icon`.

## У нашому коді

Builder міграцій відхиляє static_text на полях дати.
```

- `service` — the folder the finding lives in.
- `type` — `undocumented`, `bug`, `limitation` or `docs-mismatch`.
- `status` — `current`, `needs-recheck` or `outdated`. `needs-recheck` is a finding we keep but
  could not confirm against the code or the current docs and specs; the text says what to check in
  Zoho. An outdated finding stays while code or a decision still refers to it.
- `observed`, `checked` — when it was first seen and last confirmed.
- `source` — how it was observed: a task key, the kind of organization, the command or probe. Never
  a local path or a secret.
- `code` — the code that depends on it; leave the key out when nothing does. That code's comment
  points back at the finding's path.

Mark in the text what was inferred rather than seen as **Припущення**.

## An inventory

A document: the frontmatter and prose that explains what the sources are, how to use them and
what we took from them.

```markdown
---
title: Індекси llms.txt від Zoho
type: inventory
checked: 2026-12-11
source: ZS-95
---
```

Sections that usually help: what is included and where; what is put off; what was found but not
included, with the reason; what was not found, with the addresses checked. A behavior of the
sources themselves that surprised us (a broken index, a missing date) is a finding in
`services/`, not a line in the inventory.
