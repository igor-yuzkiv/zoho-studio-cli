# Blueprints

## Full transitions need a scope that `ZohoCRM.settings.ALL` does not cover

- **Observed:** 2026-12-07, sandbox org, probe for `z-crm:blueprints:pull` (ZO-29)
- **Spec says:** `GET /settings/blueprints/transitions` needs `ZohoCRM.settings.transitions.READ` (blueprint_transitions.yaml:3705); nothing about `settings.ALL`
- **Actually:** with `ZohoCRM.settings.ALL` and no transitions scope, `GET /settings/blueprints` and `GET /settings/blueprints/{id}?include=state,transition` answer 200, while `GET /settings/blueprints/transitions?ids=…` answers 401 `OAUTH_SCOPE_MISMATCH` — "invalid oauth scope to access this URL". After adding `ZohoCRM.settings.transitions.READ` and a new login it answers 200
- **In our code:** the scope is in the default settings; `describeBlueprintPullError` names it when the pull meets `OAUTH_SCOPE_MISMATCH`

## A blueprint lists its transitions only in brief

- **Observed:** 2026-12-07, sandbox org, probe for ZO-29
- **Spec says:** `include=transition` adds `transitions` to the blueprint (blueprints.yaml:19992-20003); their shape is not spelled out there
- **Actually:** each transition carries only `id`, `name`, `api_name`, `colour_code`, `trigger_type`, `transition_type`, `global`, `unsupported_features_present`. `owners`, `criteria`, `during_inputs` and `actions` come only from `GET /settings/blueprints/transitions?ids=<id,id,…>`. Without `include` the blueprint has no `states` or `transitions` at all
- **In our code:** the pull replaces the brief transitions with the full records

## Blueprints name a module by its legacy API name, the filter takes the current one

- **Observed:** 2026-12-07, sandbox org, probe for ZO-29
- **Spec says:** not documented
- **Actually:** blueprints of Deals carry `"module": { "api_name": "Potentials", "id": "…" }`, in the list and in the single blueprint, while their full transitions carry `"module": { "api_name": "Deals" }`. `GET /settings/blueprints?module=Deals` returns them; `module=Potentials` answers 400 `INVALID_MODULE`
- **In our code:** `--module` takes the current API name and is passed to Zoho; the files of a module are recognized by `module.id`, looked up in `GET /settings/modules`

## A transition may collect more inputs than the spec allows, including notes

- **Observed:** 2026-12-07, sandbox org, probe for ZO-29
- **Spec says:** `during_inputs` has `maxItems: 2`, items are a field or a checklist (blueprint_transitions.yaml:14339-14355)
- **Actually:** one transition returned three inputs: two of `"type": "field"` and one of `"type": "notes"` with no `field`
- **In our code:** nothing depends on it; inputs are stored as Zoho returns them

## The order of a blueprint's parts changes on every request

- **Observed:** 2026-12-07, sandbox org, consecutive runs of `z-crm:blueprints:pull` (ZO-29)
- **Spec says:** not documented
- **Actually:** with nothing changed in Zoho, two requests in a row return `states`, the brief `transitions`, the full transitions from `transitions?ids=` and a transition's `during_inputs` in different orders
- **In our code:** `sortBlueprintParts` sorts them (by id; inputs by `sequence`) before the file is written

## Transition actions and the limit on `ids`

- **Observed:** 2026-12-07, sandbox org, probe for ZO-29
- **Spec says:** `actions` lists after-transition actions (blueprint_transitions.yaml:14398); no limit on the number of `ids` is documented
- **Actually:** every transition on the org had `"actions": null`, so the shape of real actions was not seen. No blueprint had more than a few transitions
- **Assumed:** 50 ids per request is accepted; a blueprint holds up to 301 transitions (blueprints.yaml:12406-12415)
- **In our code:** the pull requests transitions 50 ids at a time and stores `actions` as Zoho returns them
