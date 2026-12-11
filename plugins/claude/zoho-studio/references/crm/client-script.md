# Client Script

## Basics

- JavaScript in the CRM page in the browser, through the ZDK API — not Deluge; the page's DOM, `window` and `fetch` are not available to it.
- A script is bound to a module, a layout, a page and an event; on another layout or page it silently does not run.

## Sources

- context7 `/websites/zohocrm_dev_explore_client-script` — the ZDK API and which events exist on which page.
- Without context7 — the Client Script pages in https://www.zoho.com/crm/developer/llms.txt ([llms-txt.md](../zoho/llms-txt.md)).
- Zoho's OpenAPI spec of the CRM has no Client Script; it covers only the REST calls a script makes.
