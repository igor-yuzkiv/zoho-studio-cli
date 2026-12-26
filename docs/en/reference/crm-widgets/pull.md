# `zoho-studio z-crm:widgets:pull`

Downloads the metadata of every widget of the Zoho CRM organization into a flat `data/zoho-crm/widgets/` folder — one JSON file per widget, as Zoho returns it. The organization's own widgets (`source: crm`) and the widgets of installed extensions (`source: extension`) are both included. The widget's code is not downloaded.

```bash
zoho-studio z-crm:widgets:pull
zoho-studio z-crm:widgets:pull --id=1023338000000123456
```

```text
Pulling widgets |████████████████████| 16/16 | WorkDriveRelatedList
Widgets saved: 16
```

The command needs a project that has been through [`zoho-studio login`](../project/login.md). The default [settings](../project/settings.md) grant `ZohoCRM.settings.ALL`, which covers the request; which narrower scope would do is not known.

These files describe the widgets the CRM has. The widgets you develop and test in the project live in `src/zoho-crm/widgets/` ([`z-crm:widgets:make`](make.md)); the pull never touches them, and the two are not linked.

## What lands on disk

```text
data/zoho-crm/widgets/
├── WorkDriveRelatedList.json
├── callture__Dialer.json
└── Click To Call.json
```

Each file holds the widget record as `GET /crm/v7/settings/widgets` returned it, with a four-space indent. The fields worth knowing:

- `hosting` — `Internal` for a widget uploaded to Zoho, with the package `version` and `file_name`; `External` for one served from `base_url`.
- `type` — `webtab`, `related_list`, `custom_button`, `settings_widget`, `setup_page`, `telephony`, …
- `start_url`, `associated_places` (where it is placed: `WEBTAB`, `RELATED_LIST`, … with an id), `permissions`, `mobile_compatible`, `active`, `created_time`, `modified_time`.

Files are named after `api_name`. Widgets of some extensions have none, and those are named after `name`. When two widgets would claim the same file name, the second one carries its `widgets_id` as well — `Dialer.1023338000007639021.json`. Widgets are processed in a fixed order, by that name and then by id, so a run always names them the same way.

**The folder mirrors the current pull.** A changed file is rewritten, and a widget removed in Zoho moves to `data/.removed/<date-time>/` — see [Pulling](../../guides/pulling.md). The run is recorded in `logs/pulls/`.

The command has no options.

## Why v7

The endpoint is not in Zoho's documentation. The command always calls API version v7, whatever `api.version` the project uses: v8 answers the same request in a poorer shape, without `start_url`, `version` and `associated_places`.

## One widget

`--id=<widgets_id>` rewrites the metadata of one widget, taken from the same list as in a full pull; a widget is identified by `widgets_id`. The file that already holds it keeps its name; a widget pulled for the first time gets a file named by the usual rule. The other files stay as they are, and nothing moves to `data/.removed/`. The build of a widget hosted by Zoho is not downloaded, as in a full pull. An id Zoho does not know ends the command with code 1 and a message, and no file changes.

## Failures

When the list cannot be fetched, the command stops with Zoho's error and writes nothing. An empty answer writes no files and is not an error.

## Logs

The log, `logs/zoho-studio-cli-<YYYY-MM-DD>.log` by default, records the start of the run, the number of widgets and any failure with its stack trace.
