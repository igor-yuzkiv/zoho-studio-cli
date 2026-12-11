# Organization variables

## Variable groups of plugins do not take new variables

- **Observed:** 2026-11-28, EU sandbox org, `POST /crm/v8/settings/variables` from a widget
  (ZO-TL-2)
- **Spec says:** `variable_group` has a `source` field, with no word on which groups accept new
  variables
- **Actually:** the org had only groups with `source` `platform_plugin` and `market_place_plugin`;
  creating a variable in one of them answered `INVALID_DATA` with `json_path`
  `$.variables[0].variable_group.id`. A group with `source: crm` is the one to use; when the org
  has none, the person has to create it
- **Assumed:** every group whose `source` is not `crm` refuses new variables
- **In our code:** nothing yet

## Listing variables of an org without any answers 204 with an empty body

- **Observed:** 2026-11-29, EU sandbox org, a widget calling `GET /crm/v8/settings/variables`
  through `zrc` with a relative path, in a test of a WorkDrive widget
- **Spec says:** `getVariables` answers `200` or `403` (variables.yaml:36-82); no `204`
- **Actually:** with no variables in the org the request answered `204` with no body; the widget
  read `data.variables` and failed with "Cannot read properties of null (reading 'variables')".
  Treating an empty answer as an empty list fixed it
- **Assumed:** whether `data` came as `null` or `''` (the fix handles both), and that other CRM
  list endpoints answer "nothing found" the same way, as record lists are known to
- **In our code:** nothing yet
