---
name: findings
description: Keeps a zoho-studio project's log of findings in findings/ — how Zoho really behaves where that differs from its documentation, and where the zoho-studio CLI or its plugin works unlike what is described — and reads it before work. Use when Zoho answers unlike what the sources say, when a zoho-studio command, instruction or skill lets you down, when the person asks to write down or remember something about Zoho, when they ask "have we seen this before", and on your own before answering about how Zoho behaves or taking on work in a place where something already broke.
---

# Findings

Findings are the project's memory of what the sources do not say: how Zoho really behaves, and where zoho-studio itself lets you down. The person passes the findings about zoho-studio on to its developers, so write them for someone outside the project. Facts in general come from the sources of the zoho-studio plugin (`/zoho-studio:sources`); a finding here outweighs the documentation and gives way to `zoho-studio instructions`.

## Goal

Every discrepancy an agent ran into is written down once — with dates, the number of repeats and a status — and the next agent finds it before stepping on it again.

## Layout

```text
findings/
  zoho/<service>/<slug>.md        # crm, workdrive, books, … — a Zoho service
  zoho-studio/cli/<slug>.md       # a command, an instruction, the emulator
  zoho-studio/plugin/<slug>.md    # a skill, a reference
```

`<slug>` is the gist in kebab-case: `invoke-wraps-answer-in-status-message.md`. No folder yet — create it.

```markdown
---
title: CONNECTION.invoke wraps the answer in details.statusMessage
first_seen: 2026-11-28
last_reproduced: 2026-11-29
repeats: 2
status: workaround
resolution: unwrap details.statusMessage
---

## Observed
What was done (a request, a command, a call) and what answered, word for word.

## Expected
What the source said — with a link to it.

## How to reproduce
The shortest way to repeat it.

## Workaround
How to get around it until it is fixed; empty — there is none.
```

- `status`: `open` — no workaround; `workaround` — there is one; `resolved` — no longer reproduces, or fixed.
- `repeats` — how many times the finding was seen, the first included; dates are `YYYY-MM-DD`.

## Workflow

1. **Search before work.** Before answering about how Zoho behaves, choosing a way to call, or taking on a place where something already broke, search `findings/` by keywords — a method name, an endpoint, an error code, a command. Tell the person what you found and take it into account: a finding outweighs the documentation and gives way to `zoho-studio instructions`.
2. **Noticed a discrepancy — check it is real.** Zoho behaves unlike a source, or a zoho-studio command, instruction or skill does something other than described. A bug in the project's own code is not a finding.
3. **A repeat — update the existing one.** The same finding is already there — increase `repeats`, set `last_reproduced` to today, add what is new to `Observed`; update `status` and `resolution` if they changed.
4. **A new one — write a file** by the format above, in the folder of the service or the part of zoho-studio. One finding — one file.
5. **Tell the person** what you wrote or updated, and the path to the file.

## Rules

- No secrets and no client data: replace tokens, client secrets, emails, names, company names and record IDs with `<token>`, `<email>`, `<record-id>`. Someone outside the project may read the finding.
- A fact, not a guess: `Observed` is what was seen; what was inferred rather than seen, mark as an assumption.
- Findings stay in the project: do not file them as issues or send them anywhere — the person passes them on.

## Output

- The findings the answer relies on.
- The path to the finding written or updated, and its `status`.
