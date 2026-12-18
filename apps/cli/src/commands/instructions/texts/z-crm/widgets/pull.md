# z-crm:widgets:pull

Downloads the metadata of every widget of the organization — its own (`source: crm`) and those of installed extensions (`source: extension`) — one JSON file per widget, as Zoho returns it.

- **Writes to Zoho:** no. **Writes locally:** `data/zoho-crm/widgets/`. **Needs login:** yes.

## When to use

To see which widgets the CRM has, where they are hosted (`hosting`: `Internal` — uploaded to Zoho, with `version`; `External` — `base_url`), their `type`, `start_url` and `associated_places`. The widget's code is not downloaded. These files are metadata of the CRM; the widgets developed in the project live in `src/zoho-crm/widgets/` and are not touched.

`--id=<widgets_id>` refreshes the metadata of one widget.

## Files

`data/zoho-crm/widgets/<api_name>.json`; a widget without `api_name` (some extension widgets) is named by `name`; a second widget with the same name gets `.<widgets_id>` before `.json`. A widget gone from Zoho is moved to `data/.removed/`.

The command always calls `GET /crm/v7/settings/widgets`, whatever `api.version` the project uses: the endpoint is not in Zoho's docs, and v8 answers it in a poorer shape. No options.
