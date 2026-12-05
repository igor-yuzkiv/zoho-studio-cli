---
name: crm-widget-add
description: Adds a Zoho CRM widget to a zoho-studio project — registers an existing widget (in the project or an external folder) so the emulator can run and test it, or creates a new one on Vue, React or plain HTML that runs in the emulator and packs with Zoho's zet. Use when the person asks to add, create, set up, scaffold or connect a CRM widget, or to start a widget on Vue or React. Writing what the widget does is crm-widget-develop.
---

# CRM widget add

Brings a widget into a project so that `z-crm:widgets:serve` runs it and its tests work, and for a new widget, so that `zet pack` builds what Zoho takes. Writing its logic and preparing the deploy is `/zoho-studio:crm-widget-develop`; testing it is `/zoho-studio:crm-widget-testing`. The order of work in a project and the rules every skill shares are in `/zoho-studio:basics`. What it relies on:

- the widget folder and `widget.json` — `zoho-studio instructions z-crm:widgets`; read it first;
- what `zet` expects and how a Vite project meets it — `${CLAUDE_PLUGIN_ROOT}/references/crm/widgets/zet-project.md`; read it before creating a widget;
- what a diagnostic log of a widget does and how to build it — `${CLAUDE_PLUGIN_ROOT}/references/crm/widgets/diagnostic-log.md`.

## Goal

The widget's `widget.json` describes it, the emulator opens it — started by its `run` command when it has one — and a new widget also passes `zet pack`.

## Workflow

### What is needed

1. **Ask**, unless the person said: an existing widget or a new one, and the widget's name. The name becomes the folder name: lowercase, digits and `-`. Then follow the subsection of that case, and finish with "Registering and checking".

### An existing widget

1. **Find its folder and how it is started** — its `package.json` scripts, its README; ask the person when unsure. Do not copy or move its code: an external widget stays where it is and `--source` points at it.
2. **Find the address** it serves the widget page at.

### A new widget

1. **Ask for the framework** — Vue, React, or plain HTML — and where the code lives: the `src/` folder of the widget (the default) or a folder outside the project.
2. **Say what will be downloaded** — the create-vite template and the npm packages — and wait for the person's agreement.
3. **Set the project up** by the `zet` reference: scaffold, `plugin-manifest.json`, `vite.config.ts`, the SDK script, mounting inside `PageLoad`, the scripts, `.gitignore`. The address and the command of its dev server are what registering takes as `--url` and `--run`. Plain HTML takes `zet init --zoho-service CRM --project-name <name>` instead, and its `app/widget.html` gets the SDK script; it is served by `zet run` over https, or by any static server over http.
4. **Offer a diagnostic log** — without it a failure in the real CRM leaves the person nothing to paste — and add it only when they agree, built by the widget's own rules. Check it in the emulator once the widget is registered: mock a `$reject` in the `zrc` shape and see that the line carries both the parsed and the raw error.

### Registering and checking

1. **Register it** with `zoho-studio z-crm:widgets:make --name=<name> --url=<address> --run=<command>`, adding `--source=<path>` for a widget whose code is not in its `src/` folder. `make` refuses a name that exists: then edit `widget.json` instead.
2. **Check it opens.** `zoho-studio z-crm:widgets:serve --widget=<name>` in the background: the emulator starts the widget and prints an address. A start failure names the command and its output; a page that says the widget did not register means the SDK script or `init()` is missing. Stop the emulator afterwards — it stops the widget too.
3. **Check it packs** — a new widget, or an existing one the person packs with zet: `bun run pack` (or `zet pack`) in the widget's folder, then list the zip. A file the widget needs that is missing from the zip has an extension zet leaves out (the reference lists them).
4. **Hand over** and offer `/zoho-studio:crm-widget-testing` to cover the widget with tests.

## Rules

- `zet` is a dependency of the plugin (`${CLAUDE_PLUGIN_ROOT}/references/dependencies.md`); when it is missing, offer `/zoho-studio:setup` rather than installing it here.
- Keep the widget's code in its own project: zoho-studio needs only `widget.json` and the testing files, so the widget stays buildable and packable on its own.
- Run Vite and create-vite with `--bun` (`bun --bun vite`, `bunx --bun create-vite`): on an older Node they fail, on Bun they work.
- Build settings go into `define` in `vite.config.ts`, not into `.env`: an agent in the project may not read `.env` (the project's `.claude/settings.json` denies it), so it could not check what it wrote there.
- One port per widget: a second widget's `server.port` and `url` take the next free port, or the first widget's `run` keeps answering for both.

## Output

- The widget's folder, its `widget.json`, and the address the emulator printed.
- For a new widget: the framework, the files created, whether it has a diagnostic log, and the zip `zet pack` produced, with its file list.
- What the person still has to do: upload the zip to Zoho, or point the widget's settings in Zoho at the page.
