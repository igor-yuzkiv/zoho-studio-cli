---
name: sources
description: Where and how to look things up about Zoho CRM development — Deluge functions, the REST API, Client Script, widgets, COQL — and how Zoho's APIs work across services (data centers and domains, OAuth scopes, connections, calling WorkDrive, Books, Desk or another service), in first-hand sources (zoho-studio instructions, the Zoho API specs searched with `zoho-studio docs:api` — CRM, Desk, WorkDrive, Books, Inventory — and context7) instead of answering from memory. Use whenever an agent needs a Zoho fact it has not just read: a Deluge built-in or task, an API endpoint, parameter, limit or error code, a scope or a connection, a ZDK or widget SDK method, a COQL clause or limit, or the cause of an authorization error.
---

# Sources

Zoho CRM changes and memory about it is often wrong or outdated. This skill gives the order of the sources and routes each topic to a reference with the basics an agent needs to ask the right question and where to find the answer. It does not repeat the documentation: read the source for the details. What the zoho-studio CLI does is in `zoho-studio instructions`; the order of work in a project is in `/zoho-studio:basics`.

## Goal

Every Zoho fact the answer or the code relies on comes from a source read in this session, and the person can see which one.

## How to look things up

Use the sources in this order and stop at the first that answers:

1. **`zoho-studio instructions`** — where the topic touches the CLI (`… z-crm:functions`, `… z-crm:widgets`, `… z-crm`). It also carries how Zoho really behaves where that differs from the documentation, as observed in real organizations; that wins over the other sources.
2. **`zoho-studio docs:api`** — an operation of the CRM, Desk, WorkDrive, Books or Inventory API: `docs:api:search <words>` finds it, `docs:api:show <operationId>` gives its scopes, parameters, body and error codes (`zoho-studio instructions docs:api`). A service that is not installed — the command names how to install it; offer `/zoho-studio:setup`.
3. **The topic's reference** (below) — the basics an agent needs to ask the right question, and the sources of the topic: its context7 library and its documentation.
4. **The sources the reference names.** context7, when its tools are available: ask a focused question; the answer quotes Zoho's pages with their URLs (the rest of the developer docs — `/websites/zoho_crm_developer`). Without context7 — the documentation address the reference gives; pages on `zohocrm.dev/explore/` and `developer.zoho.com/crm/explore/` render only in a browser and come back empty when fetched.

When sources disagree, say so to the person and go by `instructions`, then `docs:api`, then the documentation. When the organization behaves unlike every source, tell the person what was sent and what Zoho answered: that observation is worth more than any page.

## Topics

| Topic | Read when | Where |
|---|---|---|
| How Zoho's APIs work | calling a Zoho service other than the project's CRM, choosing a connection, scopes, domains, an authorization error | [zoho-platform.md](references/zoho-platform.md) |
| Deluge functions | writing or reading Deluge: built-ins, `zoho.crm.*` tasks, `invokeurl` | [deluge.md](references/deluge.md) |
| CRM REST API | an endpoint, a parameter, a limit or an error of the CRM API | [crm-rest-api.md](references/crm-rest-api.md) |
| COQL | a query: syntax, limits, filtering by field type | [coql.md](references/coql.md) |
| Client Script | the ZDK API, page events, where a script runs | [client-script.md](references/client-script.md) |
| Widgets | a widget SDK method and how it behaves in Zoho; writing a widget's logic | `/zoho-studio:widget-develop` and its SDK reference |
| | adding or creating a widget, what `zet` expects | `/zoho-studio:widget-add` |
| | testing a widget without Zoho | `/zoho-studio:widget-testing` |

## Rules

- Name the source of a Zoho fact you rely on — the `instructions` text, the context7 answer with its URL, or the `docs:api:show` operation — so the person can check it.
- Prefer a focused lookup to reading a whole document: the sources are large, and reading them whole wastes the session's context.
- Treat a claim from memory, a forum or another team's notes as a guess to verify, not as a fact.

## Output

The answer or the code, with the sources it rests on; where sources disagreed or nothing confirmed a fact, say that.
