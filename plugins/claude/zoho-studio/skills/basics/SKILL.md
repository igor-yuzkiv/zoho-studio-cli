---
name: basics
description: Working in a zoho-studio project — a folder with .zoho-studio/ where Zoho CRM is mirrored as local files and changed through the zoho-studio CLI. Use it whenever the session is in such a project, the user mentions zoho-studio or a z-crm:* command, or asks about the project's Zoho CRM — modules, fields, layouts, functions, workflow rules, blueprints, client scripts, widgets, migrations — before running any zoho-studio command and before answering from memory. It leads to `zoho-studio instructions`, the CLI's own description of its commands and files.
user-invocable: false
---

# Basics

zoho-studio is a CLI that pulls a Zoho CRM organization into local files and changes a few things in it — functions, modules and fields through migrations — from the project. This skill is where an agent starts: the order of work, the rules every skill of the plugin shares, and which skill takes which situation. What the CLI does, how to write its files, and how to read what it pulled come from `zoho-studio instructions`, built into the installed CLI and always matching it; this skill does not repeat them.

## Goal

The person's question is answered from the organization's pulled files or the change is made through the CLI, and nothing reached Zoho without their agreement.

## Workflow

1. **Find the project.** It is the nearest folder with `.zoho-studio/` up from the current one. None — offer `zoho-studio init`. The shell does not find `zoho-studio` — ask the person to run `/zoho-studio:setup`.
2. **Read the instructions.** `zoho-studio instructions` once per session; before a kind of work, the text of its group (`zoho-studio instructions z-crm` for reading the pulled files, `… z-crm:functions`, `… z-crm:migrations`, `… z-crm:widgets`); before using a command for the first time, `zoho-studio instructions <command>`. Done when you know which command or file the task needs, or that the CLI has none.
3. **Check the connection.** `zoho-studio z-crm:status` shows which organization the project is logged in to and whether it is a sandbox. "Not authorized" — the person runs `zoho-studio login`; it needs their browser.
4. **Answer from the pulled files.** A question about the organization is answered from `data/`, read as the instructions describe. Pull first when what you need is missing or the person wants the current state; a pull only reads from Zoho.
5. **Change only the project's own files** — sources, migrations, widgets, scripts, as the instructions name them. Files a pull writes are rewritten by the next pull; a change there is lost.
6. **Anything that writes to Zoho** — the instructions mark which commands do — runs only after the person agreed to that run. Tell them the organization and whether it is a sandbox or production first; pass `--yes` or `--force` only with that agreement.
7. **When the CLI cannot do it** — the instructions list what it does not do — say so plainly, and take the route below.
8. **Read the result by the exit code.** Non-zero is a failure, even when part of the work was done; the details are in the project log the instructions point to.

## Routes

| Situation | Skill |
|---|---|
| A fact about Zoho is needed — Deluge, an API operation, a scope, a connection, COQL, an SDK method | `/zoho-studio:sources` |
| The CLI has no command for the task, or it would take many | `/zoho-studio:scripts` |
| Zoho or zoho-studio behaved unlike the sources say; work starts where something already broke | `/zoho-studio:findings` |
| Refresh the pulled CRM data, or find out what changed in the CRM | `/zoho-studio:crm-pull` |
| A CRM widget: bring it into the project, then write its logic, then check it | `/zoho-studio:crm-widget-add` → `/zoho-studio:crm-widget-develop` → `/zoho-studio:crm-widget-testing` |
| The shell does not find `zoho-studio`, or a tool a skill needs is missing | the person runs `/zoho-studio:setup` |

## Rules

These hold in every skill of the plugin; the other skills point here instead of repeating them.

- **Nothing reaches Zoho without the person's agreement to that run.** Name the organization and whether it is a sandbox or production first: a change in Zoho often cannot be undone.
- **A fact about Zoho comes from a source read in this session**, found as `/zoho-studio:sources` describes, and the person hears which one: memory about Zoho is often wrong or outdated.
- **A fact about the CLI comes from `instructions`**, not from memory or from a skill: the CLI changes between versions, and `instructions` changes with it. If `instructions` and `--help` do not have a command, an option or a file format, the CLI does not have it.
- **Downloads and installs run only after the person agreed to them**: they change the person's machine and pull code from the internet.
- **Secrets stay out of the chat**: do not ask for client secrets or tokens; logging in happens in the person's terminal.

## Output

The answer with the files or the command output it rests on; for a change — what changed, where, and what still waits for the person's agreement.
