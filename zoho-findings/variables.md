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
