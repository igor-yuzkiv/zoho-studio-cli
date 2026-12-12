# 0005. `src/` holds what is developed in the studio, `data/` what comes from Zoho; widgets live in `src/zoho-crm/widgets/`

- **Status:** Accepted
- **Date:** 2026-12-12

## Decision

A project keeps two kinds of files apart by where they come from:

- **`src/`** holds everything developed in the studio and deployed to Zoho from there: functions (`src/zoho-crm/functions/`) and widgets (`src/zoho-crm/widgets/<name>/`).
- **`data/`** holds what a pull downloads from Zoho. No command writes into `src/` from Zoho, and nothing in `data/` is edited by hand.
- **What a tool writes while working** — logs, pull records, test results — goes to `logs/`. Widget test results are in `logs/zoho-crm/widgets/<name>/<test>/`, the HTML report in `logs/zoho-crm/widgets/.report/`.

A widget folder keeps the layout of [0003](0003-service-named-skills-references-and-widgets.md) inside it: `widget.json`, `src/` with the code when it lives in the project, `testing/`. A widget whose code lives elsewhere points at it with `source` in `widget.json`. The format of `widget.json` does not change.

## Context

- Widgets lived in `widgets/zoho-crm/<name>/`, the only developed artifact outside `src/`. With `z-crm:widgets:pull` the CRM's own widgets get metadata in `data/zoho-crm/widgets/`, and two top-level widget folders with different meanings would mislead.
- Test results sat inside the widget folder and had to be kept out of git by lines in the root `.gitignore`; `logs/` already holds machine-written output.
- Two projects use the studio, so moving a folder is cheap now.

## Alternatives

- **Keep `widgets/` at the root.** Rejected: it breaks the rule that the path tells where a file comes from, once `data/` gets widgets too.
- **Keep test results next to `testing/`.** Rejected: they would end up in `src/`, which holds only what is developed.

## Consequences

- The rule answers where a new artifact goes: developed and deployed — `src/zoho-crm/<group>/`; pulled — `data/zoho-crm/<group>/`.
- Existing projects move `widgets/zoho-crm/*` into `src/zoho-crm/widgets/`, update `playwright.config.ts`, `tsconfig.json` and `.gitignore`; the CLI does not look in the old place. The steps go into the change log of the release.
- `playwright.config.ts` of a project runs tests from `src/zoho-crm/widgets/`.

## Limits

Revisit when an artifact is both developed locally and pulled into one file — then the line between `src/` and `data/` needs a sync rule, not a folder.
