# z-crm:blueprints:pull

Downloads every blueprint, active or not, one JSON file per blueprint: its states, the chart Zoho draws (`chart_data`, `connections`) and the full transitions — owners, `criteria`, `during_inputs` (fields, notes, checklists to fill in during the transition) and `actions` run after it.

- **Writes to Zoho:** no. **Writes locally:** `data/zoho-crm/blueprints/`. **Needs login:** yes, with the `ZohoCRM.settings.transitions.READ` scope.

## When to use

To find how a record moves through a process: which states a picklist field goes through, who may move it, what has to be filled in and what happens after. `--module=<api_name>` refreshes the blueprints of one module and leaves the others. `--id=<zoho_id>` refreshes one blueprint with its before criteria.

## What to know

- The full transitions need `ZohoCRM.settings.transitions.READ`; `ZohoCRM.settings.ALL` does not cover it. Without it every blueprint fails with `OAUTH_SCOPE_MISMATCH` and the message names the scope: add it to `auth.scopes` and ask the person to run `zoho-studio login` again.
- `--module` takes the module's current api_name (`Deals`), while the files may name the module by its legacy api_name (`"module": { "api_name": "Potentials" }`). Match a module by `module.id` when reading.
- The full pull fetches transitions in batches, and Zoho leaves `criteria` and `during_inputs[].validation_filter.criteria` as `null` there. When those conditions matter, pull the blueprint with `--id`: it fetches each transition on its own and fills them in. It rewrites only that blueprint's file; it cannot be combined with `--module`. A later full pull sets those criteria back to `null`: a diff that only drops or adds criteria comes from the pull mode, not from a change in Zoho.
- Blueprint names are not unique: a duplicate carries its id in the file name.
