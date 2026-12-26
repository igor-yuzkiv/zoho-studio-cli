# Design of the browser app

The design reference for `apps/web`, the SPA that `zoho-studio browser` serves. New screens and
changes to the shell follow the rules below. When the shipped app and a rule disagree, either the
app is fixed or the rule is updated in the same change.

`mockups/shell-redesign.html` is the agreed target for the shell. It is a standalone page: open it
in a browser. The panel on top switches screens, sidebar variants, the environment badge and the
theme; the numbered notes explain individual decisions. Sample data in it is fictional.

## Shell

The window has two parts: the sidebar and the main column (header + content). There is no bottom
status bar.

### Sidebar

- Top: the project card — organization name, project folder, data centre.
- `Home`.
- One section per area, with a coloured dot and an uppercase title. `Zoho CRM` comes first,
  `Studio` (features of the tool itself: Widgets Lab, API docs, Pull history, Logs) after it. CRM artifacts
  and Studio features are never mixed in one section.
- Inside `Zoho CRM`, items are grouped under small subgroup titles:
  - Data model — Modules (fields and layouts live inside a module), Global picklists
  - Automation — Functions, Workflows, Blueprints, Webhooks
  - UI — Client scripts, Widgets (the organization's widgets, pulled into `data/zoho-crm/widgets/`)
  - Access — Profiles
- Artifacts that only make sense together are one item with sub-items, not separate items:
  - Workflows → Rules, Actions
  - Client scripts → Scripts, Static resources
  - API docs → one sub-item per service (CRM, Desk, WorkDrive, …)
- An item with sub-items expands when it is opened; the chevron on its right expands or collapses
  it without navigating. Sub-items carry their own counts. The choice between sibling kinds is made
  in the sidebar, never by a tab strip or a segmented switch above the list.
- Every item shows its count on the right. A group that was never pulled shows a `not pulled` pill
  instead of a bare dot.
- Bottom: Collapse. The menu is expanded by default; collapsed, it shows icons only, and hovering
  an icon shows a small menu with its name and its sub-items. A Settings item appears only when
  there is a settings screen to open.

### Header

Left to right:

1. Environment badge — `sandbox` (amber) or `production` (red).
2. Breadcrumbs down to the open artifact: `Zoho CRM / Workflows / Rules / <name>`,
   `Studio / API docs / CRM`. Every screen has a correct title.
3. Global search, `Ctrl/Cmd+K`: artifacts of every group, API operations, and commands (Pull…,
   Log in, Open in VS Code, switch theme).
4. Right: data freshness of the current screen, `Pull` (a menu: first, set apart by a divider and
   always there, `Pull all CRM…`; below it, the groups of the current screen), the last pull's state (opens its progress panel), Open project in VS Code, auth
   state, theme switch.

## Screens

### List + detail

Every artifact screen, Widgets Lab and API docs use the same pattern:

- List pane: filter (`/` focuses it), optional status chips, items grouped by a natural key
  (category, module, file type, API resource) with counts, a footer with the total and the keyboard
  hint. The width is resizable and remembered; long names are not cut at a fixed width.
- Detail header: API name in mono with a copy button, the display name with a copy button, pills
  for type and state, actions on the right, tabs below.
- Detail body: the main content on the left, a details rail on the right (metadata, file, relations)
  so wide screens are not a narrow strip in empty space.
- Relations go both ways: rule ⇄ action, script ⇄ static resource, function ← its callers
  (`Used by`).
- The selected item and the tab are in the URL; switching items keeps the current tab.

### Home

A launcher, not a wall of counters. In order: project header, a large search field, recently
opened, what the last pull changed, data freshness as a compact table grouped like the sidebar (no pull actions: pull lives in the
header menu), and on the right: needs attention (failed pulls,
groups never pulled or stale), Studio shortcuts, recent pulls grouped by run.

### Pull

- `Pull all CRM…` (header menu) opens a dialog that lists every CRM group, grouped like the sidebar,
  each with its count and freshness and a checkbox, all checked; unchecking a group leaves it out.
  A warning sits next to a group whose pull replaces others (Modules replaces fields and layouts).
- Pulling by module lives on the `Pull` tab of a module: a checklist of the groups whose pull takes
  `--module` (fields, layouts, workflow rules, workflow actions, blueprints), fields and layouts
  checked by default, and the commands that will run.

## Quick actions

Things a developer does all the time are one click or one key away:

- Open in VS Code — the project (header) and the artifact (detail header, primary button).
- Copy — absolute path, relative path, name, API name; `⧉` on hover wherever a name or path is shown.
- The `⋯` menu of an artifact: Open in VS Code, Reveal folder, Copy path, Copy relative path,
  Copy API name, Open in Zoho CRM, Pull this artifact. Pull this artifact refreshes only the open
  artifact (the group's pull with `--id`), never the whole group or a module of it.
- One action appears once per screen: no duplicate `Copy path` in the header and the detail header.
- `Open in Zoho CRM` appears only where the CRM address can be built from pulled data; pulled
  artifacts do not carry it today, so the menu leaves it out.

## States

Every list has distinct states for loading, error, an empty group, and a filter with no results.
An error never looks like an empty list. An empty state says what to do next.

## Visual rules

- Colours come only from theme tokens (`apps/web/src/styles/main.css`, `--zs-*`); no hard-coded
  Tailwind palette colours in components.
- Accent `#ea580c` (`#f97316` in the dark theme, so it reads on grey) marks the current selection and the primary action, nothing else.
- Area colours: CRM blue, Studio violet.
- Icons come from lucide; no text glyphs as icons.
- The dark theme is dark grey, not black, with readable secondary text. Reference values from the
  mockup: background `#25262b`, surface `#2e3036`, line `#43454d`, text `#f2f2f4`, muted `#c9cad1`,
  faint `#a3a5ae`, hover `#383a41`; code colours are lightened (keyword `#d8a8ff`, function
  `#8cc4ff`, string `#8fdc9a`).

## Decisions

- What the last pull changed comes from the server's own records of each run (`logs/pulls/`), not
  from the change reports in `changes/`.
- The project card does not switch projects: one server serves one project.
- With the sidebar collapsed, sub-items are reached from the menu that opens on hover.
