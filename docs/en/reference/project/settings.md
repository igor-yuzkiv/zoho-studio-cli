# Settings

A project keeps everything it needs in **one file**: `.zoho-studio/settings.json`. Every command
reads it, and [`zoho-studio init`](init.md) creates it.

**The file holds no secrets.** Client secrets and tokens live outside the project, in
`~/.zoho-studio` — see [`zoho-studio login`](login.md). `init` still puts a `.gitignore`
next to the file, which keeps it and `org.json` out of git, and writes it with `chmod 0600`.

## The file

```json
{
    "auth": {
        "baseUrl": "https://accounts.zoho.com",
        "scopes": [
            "ZohoCRM.settings.modules.READ",
            "ZohoCRM.settings.fields.READ",
            "ZohoCRM.settings.workflow_rules.READ",
            "ZohoCRM.settings.functions.READ",
            "ZohoCRM.org.READ",
            "ZohoCRM.settings.client_scripts.READ",
            "ZohoCRM.settings.static_resources.READ",
            "ZohoCRM.settings.transitions.READ",
            "…"
        ]
    },
    "api": {
        "baseUrl": "https://www.zohoapis.com",
        "version": "v8"
    },
    "logs": {
        "file": "logs/zoho-studio-cli.log"
    },
    "presets": {
        "pull-crm": ["z-crm:org:info", "z-crm:modules:pull", "…"]
    },
    "zohoCrm": {
        "functions": {
            "changelogTemplate": "Deployed {date}",
            "naming": {
                "enabled": true,
                "vendor": "",
                "categoryPrefixes": {
                    "Button": "btn",
                    "Automation": "wf",
                    "Schedule": "sh",
                    "Related List": "rl",
                    "Standalone": "sa",
                    "Signals": "sig",
                    "Validation Rule": "vr"
                }
            }
        }
    }
}
```

**Where the pulled files go is not configurable.** Every artifact lands under `data/` at a fixed
path — `data/zoho-crm/functions`, `data/zoho-crm/modules`, `data/zoho-crm/workflows` — so that the CLI can rely on the layout.
See [`zoho-studio init`](init.md) for the whole tree.

Every value in the file is **yours**: you fill it in, the CLI only reads it.

`auth.baseUrl` and `api.baseUrl` name the Zoho data center. The defaults are the US one; an account
in another region needs both changed to its domain — for Europe, `https://accounts.zoho.eu` and
`https://www.zohoapis.eu`; likewise `.in`, `.com.au`, `.jp`, `.ca`, `.com.cn`.

`logs.file` names the log, relative to the project root. The CLI writes one file per day and puts the local date before the extension: with the default `logs/zoho-studio-cli.log`, the lines of December 26, 2026 go to `logs/zoho-studio-cli-2026-12-26.log`. The folder is created on the first line written. With the first line a command writes, files older than 14 days are deleted; the number is fixed.

The log holds the progress of every pull and preset, and the error of any command that fails inside a project. Each line is a JSON object with these levels:

- `error` — a command or one of its items failed;
- `warn` — Zoho refused something it does not support (`NOT_SUPPORTED`), or a pull finished without some of its items;
- `info` — a start, a count, a finish.

`runId` is the same on every line of one run — one command, one preset with all its steps, or one pull from the browser page — and is also the name of the run's record in `logs/pulls/`. Of a failed request the log keeps the method, the address without query values, the status, and Zoho's code and message. Tokens, cookies, request bodies and the arguments of a function you run are never logged.

The `logs/` folder `init` creates carries a `.gitignore` that keeps `*.log` out of git. Point `logs.file` somewhere else and that no longer applies — add the new path to your `.gitignore` yourself.

`auth.scopes` is the permission list [`zoho-studio login`](login.md) asks Zoho for, and
the same list appears on the consent screen. Trim it to what you actually use — a scope the CLI
never received is a scope it cannot silently use. Zoho fixes the scopes at the moment you consent,
so a project authorized before the client script, static resource, layouts and blueprint transitions scopes were added has to run
`login` again before their `z-crm:*:pull` commands work. `ZohoCRM.settings.ALL` does not cover
`ZohoCRM.settings.transitions.READ`, which `z-crm:blueprints:pull` needs.

`presets` names command sequences for [`zoho-studio preset`](preset.md). Like any other
section, it merges with the built-in one by key, so a preset you add sits next to
`pull-crm` instead of removing it.

`zohoCrm.functions.naming` decides the API name [`zoho-studio z-crm:functions:make`](../crm-functions/make.md)
proposes: `<vendor>_<category prefix>_<module>_<purpose>`, such as `oz_wf_programs_refresh_pricing`.
An empty `vendor` drops that segment; a category missing from `categoryPrefixes` is spelled out in
snake case; `enabled: false` makes the command ask for the API name directly. Set only what you
change — `{ "vendor": "oz" }` keeps the default prefixes.

`zohoCrm.functions.changelogTemplate` is the changelog [`zoho-studio z-crm:functions:deploy`](../crm-functions/deploy.md)
sends when you give none; `{date}` becomes the deployment date in UTC.

Every key is optional. Anything you leave out falls back to a built-in default, so an empty object
is a valid project. A key you do write **replaces** the default rather
than adding to it — that holds for the lists too, so a shortened `auth.scopes`
stays exactly as short as you wrote it. That also means you can delete a key to return to
the default instead of hunting for the original value.

A key the CLI does not know is kept and ignored.

## How reading works

`loadProjectSettings()` reads the file through [bunfig](https://github.com/stacksjs/bunfig) and
deep-merges it into the defaults. `getProjectSettings()` wraps it with a cache, and is what
commands call: it walks up from the current folder to the nearest project root and returns both
that path and the settings, so a command works from any subfolder and no command has to look for
the project itself.

Three behaviors worth knowing before you rely on them:

- **Outside a project it fails.** `getProjectSettings()` throws with a hint to run `init` when no
  parent folder holds a settings file. Only the lower-level `loadProjectSettings()` silently
  returns the defaults for a missing file.
- **Environment variables are ignored.** bunfig would otherwise map a `SETTINGS_*` prefix onto the
  defaults, and a stray `SETTINGS_API_BASEURL` in your shell would silently replace a value the
  project file never mentioned. That is turned off.
- **Reads are cached for the lifetime of the process.** A single run reads the settings from
  several places and should see one consistent picture, so edits made from outside while a command
  runs are not picked up.

## How writing works

bunfig only reads, so `saveProjectSettings()` writes the file itself: it serializes the whole
object as JSON, creates the folder if needed, applies `chmod 0600`, and updates the cache so the
rest of the run sees the new values.

It always writes the **whole** object. To change one value, read the settings, change the field,
and write the result back — do not hand it a partial object.

## Where the code lives

| File | Role |
| --- | --- |
| `packages/core/src/config.ts` | File and folder names shared by every area, and path helpers |
| `packages/zoho-crm/src/zoho-crm.config.ts` | The fixed CRM artifact folder names |
| `packages/core/src/settings/types.ts` | The `ProjectSettings` shape |
| `packages/core/src/settings/default.settings.ts` | The defaults every read merges into |
| `packages/core/src/settings/settings.loader.ts` | `loadProjectSettings()`, `findProjectPath()` |
| `packages/core/src/settings/settings.store.ts` | `getProjectSettings()`, `saveProjectSettings()`, the cache |

`saveProjectSettings()` takes the project path explicitly — `init` writes the very first settings
file, when there is no project to find yet.
