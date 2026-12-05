# Findings

What this project learned that the sources do not say: how Zoho really behaves where that differs from its documentation, and where zoho-studio — the CLI or its Claude Code plugin — works unlike what is described. Agents write and read these files with the `/zoho-studio:findings` skill of the zoho-studio Claude Code plugin, which holds the format.

```text
findings/
  zoho/<service>/<slug>.md        # crm, workdrive, books, …
  zoho-studio/cli/<slug>.md
  zoho-studio/plugin/<slug>.md
```

One finding is one file: a frontmatter with `title`, `first_seen`, `last_reproduced`, `repeats`, `status` (`open`, `workaround`, `resolved`) and `resolution`, then what was observed, what was expected, how to reproduce it and the workaround. Findings carry no secrets or client data, so the ones about zoho-studio can be passed on to its developers.
