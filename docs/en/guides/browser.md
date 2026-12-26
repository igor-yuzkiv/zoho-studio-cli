# Browser

`zoho-studio browser` opens the project in a web app on your computer: you see everything that was
downloaded, grouped by kind, and can refresh any group with a click.

```bash
zoho-studio browser               # opens your default browser
zoho-studio browser --no-open     # only prints the address
```

The app runs until you press Ctrl+C in the terminal. It is reachable only from your own computer.

## What you can do in it

- **Browse** the downloaded files by group — modules, functions, workflows, and the rest — and open
  any of them. A module's page shows its fields and its layouts — sections, the fields in each, and
  the expression of every formula field — and the module's **Pull** tab pulls the groups you check — fields and layouts by default, also its workflow rules, workflow actions and blueprints — for that module.
- **Pull again** any group; the page shows the progress and the same summary the command prints.
  One pull runs at a time.
- **Start from Home**: recently opened artifacts, what the last pull changed, how fresh each group is, and what needs attention.
- **Read the history** of pulls in **Pull history**: what each run changed and what it could not pull.
- **Read the log** of the CLI on the **Logs** page, by level and by command.
- **See the git state** from the header: the branch, commits to push and pull, and the uncommitted files named as artifacts, plus the recent commits.
- **Find anything** with `Ctrl+K` (`⌘K` on macOS): an artifact of any group, an API operation, or a command such as a pull, logging in, or switching the theme.
- **Log in** from the header when the project is not logged in yet, the same way as
  `zoho-studio login`.
- **Look up Zoho APIs** in **API docs**: the operations of CRM, Desk, WorkDrive, Books and Inventory,
  searchable, each with its scopes, parameters, body and error codes — the
  [agent docs](agent-docs.md) `bun run setup` installed.

More: [browser reference](../reference/project/browser.md).
