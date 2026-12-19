---
name: project-upgrade
description: "Brings an existing zoho-studio project up to the version of this clone: reads the project's recorded version, collects the project steps of every later change log, checks each against the project, and applies the agreed ones. Use when the user asks to update, upgrade or migrate a project to the current studio version, or runs /project-upgrade with a path."
argument-hint: "<path to the project>"
---

# Project upgrade

For a project made by an earlier version of zoho-studio: it moves the project's files to the layout of the version in this clone. It does not update the machine — that is `git pull`, `bun run setup` and `/zoho-studio:setup` — and it relies on the clone being already updated. The steps come from the "How to update" sections of `CHANGELOG/v*.md`; this skill decides which apply and carries them out with the user.

## Goal

The project's files match the current version, `.zoho-studio/version` holds it, and the user knows every step that was applied, declined or left to them.

## Workflow

1. **Check the project.** The path holds `.zoho-studio/`, and `git status` in it is clean. A dirty tree — stop and say so: otherwise the upgrade's changes cannot be told apart from the user's. Done when both hold.
2. **Find the project's version.** Read `.zoho-studio/version`. When it is missing, infer the version from the signs below and ask the user to confirm it. Done when the user confirmed the starting version, or it was read from the file.
3. **Collect the steps.** The target is `version` in this clone's root `package.json`. Read every `CHANGELOG/v*.md` newer than the starting version, up to the target, and take from "How to update" only what concerns a project: the "Existing projects" subsection, or in older logs the part after "In an existing project". Commands for the machine (`git pull`, `bun run setup`, reloading plugins) are not project steps. Done when you have, per version, its project steps or "none".
4. **Check each step against the project.** For each: already done, needed, does not apply (e.g. a widget step in a project without widgets), or conflicts — the file was changed by the user in a way the step does not foresee. Done when every step has one of those states and, for a conflict, what exactly differs.
5. **Show the plan** as one list in version order: each needed or conflicting step with its version, the files it touches and the exact change; done and inapplicable steps in one line each. Ask for agreement per step; for a conflict, propose how to merge it. Done when the user answered for every step.
6. **Apply the agreed steps** in version order: a move with `git mv`, so history follows the file. Done when every agreed step is applied or reported as failed.
7. **Verify.** `bunx tsc --noEmit` in the project when it has `tsconfig.json`; when it has widgets, offer to run their tests (`bunx playwright test`) — they start a browser and take time. Done when the checks pass, or the failures are shown with their output and the step that caused them.
8. **Record the version.** Write the target version into `.zoho-studio/version`, a single line. Done when the file holds it.
9. **Offer a commit** in the project's repository with the applied steps in its body; commit only on the user's yes. Done when committed or declined.

## Signs of a project's version

For a project without `.zoho-studio/version`, by the change logs. A project matches the latest version whose sign it has:

| Sign | Version |
|---|---|
| widgets in `src/zoho-crm/widgets/<name>/` | 4.4.0 or later |
| widgets in `widgets/zoho-crm/<name>/` | 4.0.0 – 4.3.x |
| widgets in `widgets/<name>/testing/` | 2.0.0 – 3.x |
| widgets in `widgets/<name>/` with `scenarios/` or `tests/` beside the code | before 2.0.0 |
| `findings/README.md` and no `.claude/skills/findings/` | 3.1.0 or later |
| `.claude/skills/findings/` | 3.0.0 |
| `data/.removed/` in `.gitignore` | 1.1.0 or later |

When the signs leave a range, take its earliest version: step 4 marks what is already done, so starting too early costs a few checks, while starting too late skips steps.

## Rules

- Never run `zoho-studio init --force` in the project: it resets `.zoho-studio/settings.json`. A file a step says to take from a new project — copy it from a fresh `zoho-studio init` in a temporary folder of the scratchpad.
- A step that adds an OAuth scope ends with `zoho-studio login`, which needs a browser: change the settings, then tell the user to run the login.
- `.zoho-studio/settings.json` is kept out of git and may hold the user's values: change only the keys a step names, and show the change.
- Apply only what a change log says. A difference from a new project that no step covers — report it as a finding, do not fix it.

## Output

- The starting and the target version, and how the starting one was found.
- Each step with its version and final state: applied, already done, not applicable, declined, failed (with the reason).
- The checks and their results.
- What the user has to do: a login, a conflict left to them, the commit if declined.
