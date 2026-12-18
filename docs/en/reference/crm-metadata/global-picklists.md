# `zoho-studio z-crm:global-picklists:pull`

Downloads every Zoho CRM global picklist into a flat `data/zoho-crm/global-picklists/` folder — one JSON file
per picklist, including the `pick_list_values` that the picklist list alone does not carry.

```bash
zoho-studio z-crm:global-picklists:pull
zoho-studio z-crm:global-picklists:pull --id=1023338000000123456
```

```text
Pulling global picklists |████████████████████| 14/14 | Source
Global picklists found: 14
Global picklists saved: 14
Global picklists failed: 0
```

The command needs a project that has been through [`zoho-studio login`](../project/login.md), with
the `ZohoCRM.settings.global_picklist.READ` scope granted. Without it Zoho answers
`OAUTH_SCOPE_MISMATCH`; the scope is in the default [settings](../project/settings.md), so a project created
before it existed has to add it to `auth.scopes` and log in again.

## What you get

```text
data/zoho-crm/global-picklists/
  Industry.json
  Source.json
  Time_Zone.json
```

Each file is one picklist exactly as Zoho returned it from `settings/global_picklists/{id}` — the
metadata plus every value with its `actual_value`, `display_value`, and `sequence_number`. Files are
named after `api_name`; a picklist whose name leaves no usable file name is stored under its id.

The folder mirrors what Zoho answered: a file whose content did not change stays as it is, a changed one is rewritten, and picklists deleted in Zoho move to `data/.removed/<date-time>/` — see [Pulling](../../guides/pulling.md). Nothing is moved until the list request succeeds, so a failed run leaves the previous snapshot in place.

## One picklist

`--id=<zoho_id>` pulls one global picklist with its values. The file that already holds it is rewritten under its name; a picklist pulled for the first time gets a file named by the usual rule. The other files stay as they are, and nothing moves to `data/.removed/`. An id Zoho does not know ends the command with code 1 and a message, and no file changes.

## When a single picklist fails

The list is fetched once, then each picklist is fetched on its own, with a short pause between
requests. A picklist that fails is reported by name at the end, its file from an earlier pull stays as it was, and the run continues:

```text
Global picklists saved: 13
Global picklists failed: 1
  - Time_Zone: permission denied (OAUTH_SCOPE_MISMATCH)
```

A failure of the list request itself stops the command, because there is nothing to iterate over
and nothing has been written or moved yet.

Which fields use a global picklist is not part of this command — that association endpoint needs a
scope Zoho has not granted here. What each module's fields hold comes from
[`z-crm:fields:pull`](fields.md).
