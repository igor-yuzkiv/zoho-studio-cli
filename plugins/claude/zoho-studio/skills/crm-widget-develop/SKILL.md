---
name: crm-widget-develop
description: Writes and changes the logic of a Zoho CRM widget in a zoho-studio project and prepares it for deploy — JS SDK calls and Zoho API calls from the widget, a check in the emulator, the zet package and a deploy instruction for the person — and finds out why a widget works in the emulator but not in Zoho CRM. Use when the person asks to write or change what a CRM widget does, to call the CRM or another Zoho service from a widget, to prepare a widget for deploy, or says a deployed widget fails.
---

# CRM widget develop

Work on the code of an existing widget — from an SDK call to the package and the deploy instruction — and the search for the cause when the deployed widget fails. Creating a widget is `/zoho-studio:crm-widget-add`; checking it without Zoho is `/zoho-studio:crm-widget-testing`. The order of work in a project and the rules every skill shares are in `/zoho-studio:basics`. What it relies on:

- the widget folder and the emulator — `zoho-studio instructions z-crm:widgets`;
- the SDK's methods, their status in Zoho's docs and notes on how they behave in a real CRM — `${CLAUDE_PLUGIN_ROOT}/references/crm/widgets/embedded-sdk.md`; search it by the method's name;
- what a method answers — context7 `/websites/zohocrm_dev_explore_widgets_v1_5`;
- how Zoho's APIs work — data centers and domains, scopes, connections — `/zoho-studio:sources`.

## Goal

The widget does what the person asked, the changed behavior is checked in the emulator, the package builds with `zet pack`, and the person has a deploy instruction — or, for a widget that fails in Zoho CRM, the person knows the cause and what fixes it.

## Workflow

### Writing or changing the logic

1. **Read the widget** — `widget.json`, the code at `source`, and `zoho-studio instructions z-crm:widgets`. No widget yet — `/zoho-studio:crm-widget-add` first.
2. **The widget creates fields, modules or variables in the organization** — check what is already there first, by "Before creating a field or a module" in `zoho-studio instructions z-crm`: an existing field under another case, or a system module that refuses new fields, makes the widget fail in the real CRM. Put what you found into the mocks too — the existing field, the system modules — so the tests see the organization as it is.
3. **Prefer the SDK's own methods.** When a `ZOHO.CRM.*` method covers what the widget needs — a record, related records, users, metadata, a file — call it rather than the REST API through `zrc` or a connection: it needs no connection or scopes, and the emulator mocks it by name. Find every method you are about to call in the reference before using it. A method marked `source-only` is not in Zoho's docs — tell the person you rely on the SDK's code.
4. **A call to a Zoho API** that no SDK method covers — the CRM's REST API or another service's — find out first through `/zoho-studio:sources` how to make it from a widget: the way to call, the domain, the connection and its scopes. Find the operation, its scopes, body and error codes with `zoho-studio docs:api:search` and `docs:api:show` when the service's spec is installed, and handle the listed error codes in the widget. Name to the person the connections the code expects: the service and the scopes. The name of a connection is the person's: they create it in Zoho under a name of their own, and a name the code made up fails as `Connection does not exist`. Ask for the name before writing the call, or make it a setting of the widget.
5. **Check the behavior** with `/zoho-studio:crm-widget-testing`: every changed behavior has a passing test.
6. **Build the package** — `zet pack` (or the project's `pack` script) — and check the zip holds everything the widget needs.
7. **Write the person a deploy instruction:** what to upload, which connections to create, what to check after the deploy.

### The widget works in the emulator but not in Zoho CRM

1. **Get what Zoho answered.** Ask the person for the text of the widget's diagnostic log. A widget without one — for the browser console and the answer of the failing request, and offer to add a log (`${CLAUDE_PLUGIN_ROOT}/references/crm/widgets/diagnostic-log.md`).
2. **Compare it with what the tests mock.** The emulator answers from mocks, so a difference between the mock and Zoho's real answer — a status, a shape, an error code, a missing connection or scope — is the usual cause. Look the method or the operation up in the sources above.
3. **Reproduce it locally**: put Zoho's real answer into a mock and write the test that fails on it, with `/zoho-studio:crm-widget-testing`; then fix the widget by the steps of the first subsection.
4. **A behavior of Zoho the sources do not have** — offer to record it with `/zoho-studio:findings`.

## Rules

- The person deploys: you prepare the package and the instruction. The condition of `/goal` or another autonomous goal does not require actions that need the person's permission — a deploy, creating a connection, writing to the organization; phrase it as "the package is built, the tests pass, the deploy instruction is written", or the goal can never be met.

## Output

- What changed in the widget's code, and how it calls each API.
- The result of the tests in the emulator and the path to the package.
- The deploy instruction; the `source-only` methods the code relies on.
- For a widget that failed in Zoho CRM: the cause, with Zoho's answer it rests on.
- The findings recorded or offered to record.
