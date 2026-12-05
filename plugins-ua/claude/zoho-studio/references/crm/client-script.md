# Client Script

## Basics

- JavaScript на сторінці CRM у браузері через API ZDK — не Deluge; DOM сторінки, `window` і `fetch` йому недоступні.
- Скрипт прив'язаний до модуля, layout, сторінки й події; на іншому layout чи сторінці він мовчки не спрацьовує.

## Sources

- context7 `/websites/zohocrm_dev_explore_client-script` — API ZDK і які події є на яких сторінках.
- У специфікації OpenAPI CRM від Zoho Client Script немає; вона покриває лише REST-виклики, які робить скрипт.
