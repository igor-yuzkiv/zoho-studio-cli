---
name: sources
description: Where and how to look things up about Zoho — how its APIs work across services (data centers and domains, OAuth scopes, connections, calling CRM, WorkDrive, Books, Desk or another service), and what belongs to one service, such as Zoho CRM's Deluge functions, REST API, COQL, Client Script and widgets — in first-hand sources (zoho-studio instructions, the Zoho API specs searched with `zoho-studio docs:api`, the plugin's references and context7) instead of answering from memory. Use whenever an agent needs a Zoho fact it has not just read: a Deluge built-in or task, an API endpoint, parameter, limit or error code, a scope or a connection, a ZDK or widget SDK method, a COQL clause or limit, or the cause of an authorization error.
---

# Sources

Zoho changes, and memory about it is often wrong or outdated. This skill gives the order of the sources and a map of the plugin's references: the basics an agent needs to ask the right question, and where the answer is. It does not repeat the documentation: read the source for the details. The order of work in a project and the rules every skill shares are in `/zoho-studio:basics`.

## Goal

Every Zoho fact the answer or the code relies on comes from a source read in this session, and the person can see which one.

## How to look things up

Use the sources in this order and stop at the first that answers:

1. **`zoho-studio instructions`** — where the topic touches what the CLI does (`zoho-studio instructions z-crm`, `… z-crm:functions`, `… z-crm:widgets`). It also carries how Zoho really behaves where that differs from the documentation, as observed in real organizations; that wins over the other sources.
2. **`zoho-studio docs:api`** — an operation of a service whose API spec is installed: `docs:api:search <words>` finds it, `docs:api:show <operationId>` gives its scopes, parameters, body and error codes, and ends with the path to Zoho's own description of the operation with the full schemas and examples (`zoho-studio instructions docs:api`). A service that is not installed — the command names how to install it; offer `/zoho-studio:setup`.
3. **The topic's reference** (below) — the basics, and the sources of the topic: its context7 library and its documentation.
4. **The sources the reference names.** context7, when its tools are available: ask a focused question; the answer quotes Zoho's pages with their URLs. Without context7 — the section's `llms.txt` from `${CLAUDE_PLUGIN_ROOT}/references/zoho/llms-txt.md`, which leads to the page as Markdown; for a section without one, the documentation address the reference gives; pages on `zohocrm.dev/explore/` and `developer.zoho.com/crm/explore/` render only in a browser and come back empty when fetched.

When sources disagree, say so to the person and go by `instructions`, then `docs:api`, then the documentation. When the organization behaves unlike every source, tell the person what was sent and what Zoho answered, and record it with `/zoho-studio:findings`: that observation is worth more than any page.

## Topics

The references are grouped as the plugin's `references/` folder is: what every Zoho service shares, then one group per service. They describe Zoho alone; what a zoho-studio project adds to a topic is in the last column.

### Zoho — every service

| Topic | Read when | Reference | In a zoho-studio project |
|---|---|---|---|
| How Zoho's APIs work | calling a service, choosing a connection, scopes, domains, an authorization error, which service documents what | `${CLAUDE_PLUGIN_ROOT}/references/zoho/platform.md` | `zoho-studio z-crm:status` names the organization's data center; `docs:api` covers the services listed by `zoho-studio instructions docs:api` |
| Zoho's `llms.txt` indexes | context7 is not available, or a detail has to be checked against the current page of the documentation | `${CLAUDE_PLUGIN_ROOT}/references/zoho/llms-txt.md` | — |
| Deluge | writing or reading Deluge: built-ins, `zoho.<service>.*` tasks, `invokeurl` | `${CLAUDE_PLUGIN_ROOT}/references/zoho/deluge.md` | the files of a CRM function, its declaration and how Zoho treats the code — `zoho-studio instructions z-crm:functions`; `z-crm:functions:run` runs code in the organization for real |

### Zoho CRM

| Topic | Read when | Reference | In a zoho-studio project |
|---|---|---|---|
| REST API | an endpoint, a parameter, a limit or an error of the CRM API | `${CLAUDE_PLUGIN_ROOT}/references/crm/rest-api.md` | the operation — `docs:api:search <words> --service crm`; the organization's own modules and fields are already pulled — `zoho-studio instructions z-crm` |
| COQL | a query: syntax, limits, filtering by field type | `${CLAUDE_PLUGIN_ROOT}/references/crm/coql.md` | a field's type is in the pulled fields |
| Client Script | the ZDK API, page events, where a script runs | `${CLAUDE_PLUGIN_ROOT}/references/crm/client-script.md` | the organization's scripts are pulled with their source |
| Widget SDK | a `ZOHO.CRM.*`, `zrc` or `ZDK.Client` method, its status in Zoho's docs and how it behaves in a real CRM; search by the method's name | `${CLAUDE_PLUGIN_ROOT}/references/crm/widgets/embedded-sdk.md` | which methods the emulator answers — `zoho-studio instructions z-crm:widgets` |
| A widget project for `zet` | what `zet` expects and packs, a Vite project (Vue, React) set up for it | `${CLAUDE_PLUGIN_ROOT}/references/crm/widgets/zet-project.md` | bringing the widget into the project — `/zoho-studio:crm-widget-add` |
| A widget's diagnostic log | a widget fails in the real CRM; adding a log the person can paste | `${CLAUDE_PLUGIN_ROOT}/references/crm/widgets/diagnostic-log.md` | finding the cause — `/zoho-studio:crm-widget-develop` |

### Another Zoho service

No reference of its own: start from the services table in `${CLAUDE_PLUGIN_ROOT}/references/zoho/platform.md` — the service's documentation and its context7 library — and from `zoho-studio docs:api` when its spec is installed.

## Rules

- Name the source of a Zoho fact you rely on — the `instructions` text, the `docs:api:show` operation, the reference, or the context7 answer with its URL — so the person can check it.
- Prefer a focused lookup to reading a whole document: the sources are large, and reading them whole wastes the session's context.
- Treat a claim from memory, a forum or another team's notes as a guess to verify, not as a fact.

## Output

The answer or the code, with the sources it rests on; where sources disagreed or nothing confirmed a fact, say that.
