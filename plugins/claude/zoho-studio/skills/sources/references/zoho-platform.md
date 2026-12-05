# How Zoho's APIs work

What every Zoho service shares, whatever calls it — a Deluge function, a widget, a Client Script or a script of the project — and where each service documents its own API. Details of one operation are always in that service's documentation.

## Data centers and domains

An organization lives in one data center (DC), and every address of its services carries the DC's domain. A call to the wrong DC fails with an authorization error (`invalid oauth token`, `INVALID_TOKEN`), not with "not found".

| DC | Accounts (OAuth) |
|---|---|
| US | `accounts.zoho.com` |
| EU | `accounts.zoho.eu` |
| IN | `accounts.zoho.in` |
| AU | `accounts.zoho.com.au` |
| CN | `accounts.zoho.com.cn` |
| JP | `accounts.zoho.jp` |
| UK | `accounts.zoho.uk` |
| SA | `accounts.zoho.sa` |
| CA | `accounts.zohocloud.ca` |

Sources: https://www.zoho.com/accounts/protocol/oauth/multi-dc.html, https://www.zoho.com/crm/developer/docs/api/v8/multi-dc.html.

The APIs live at `www.zohoapis.<the same suffix>` — the docs show it for `com`, `eu`, `in` and `com.cn`. The token answer names the API domain in `api_domain`: use it when you have it, and take the rest from the docs of the service rather than from the pattern.

How to find the organization's DC:

- in a zoho-studio project — `zoho-studio z-crm:status`;
- in a widget — its own address: Zoho serves widgets from `https://<id>.zappsusercontent.<dc>/…`, so the API domain is `www.zohoapis.<dc>`;
- otherwise — the domain the person opens Zoho CRM at, or ask them.

An address built in code takes the DC from one of these, never a constant: the same code then works in every organization.

## OAuth scopes

- A scope is `<Service>.<resource>.<operation>`: `ZohoCRM.modules.READ`, `ZohoCRM.settings.variables.CREATE`, `WorkDrive.files.ALL`. Each service has its own; a CRM scope gives nothing in WorkDrive.
- The scopes an operation needs are in its documentation. For the services in the `docs:api` column below, `zoho-studio docs:api:show <operationId>` prints them; for the CRM also https://www.zoho.com/crm/developer/docs/api/v8/scopes.html.
- A missing scope answers `OAUTH_SCOPE_MISMATCH` or `invalid oauth scope`.

## Connections

A connection is a named, stored authorization to one service, made by a person in the Zoho UI (https://help.zoho.com/portal/en/kb/crm/developer-guide/connections/articles/connections). Deluge, widgets and Client Scripts call other services through connections by name.

- A person creates it and grants its scopes; an agent cannot. Tell the person the service, the scopes and the name the code expects.
- One connection authorizes one service: calling the CRM and WorkDrive takes two connections.
- A connection has only the scopes chosen when it was made. Before relying on one for an operation, check its scopes cover that operation; a scope the documentation lists for the operation is not in the connection by itself.

## Calling from each environment

| Environment | Its own CRM | Other services |
|---|---|---|
| Deluge function | `zoho.crm.*` tasks | `zoho.<service>.*` tasks where they exist; `invokeurl` with `connection: "<name>"` ([invokeurl](https://www.zoho.com/deluge/help/webhook/invokeurl-api-task.html)) |
| Widget (JS SDK) | `ZOHO.CRM.API.*`; `zrc` with a relative path `/crm/v7+/…` — as the signed-in user, no connection | `ZOHO.CRM.CONNECTION.invoke` or `zrc` with `connection` |
| Client Script | ZDK, `zrc` | `zrc` with `connection` |
| Project script | the `@zoho-studio/*` packages with the project's tokens (`/zoho-studio:scripts`) | the service's REST API with a token of its scopes |

The widget SDK's methods and how they behave are in the reference of `/zoho-studio:widget-develop`.

## Answer formats

- An API of a Zoho service other than the CRM answers in its own format (WorkDrive answers errors as JSON:API, an `errors` array); read the format in that service's docs before parsing.
- A service may answer unlike its docs. WorkDrive answered `201` to `POST /api/v1/files` both times a folder with the same name was created in the same parent, where its spec promises `200` and `409` `R801` on a name conflict: look for an item with that name before creating one instead of relying on the conflict.

## Services

An empty context7 cell means no library was found there yet; search again by the service's name. The `docs:api` column names the service for `zoho-studio docs:api` — its spec is installed by `/zoho-studio:setup` — or what is known about its spec otherwise.

| Service | API documentation | context7 | `docs:api` |
|---|---|---|---|
| CRM | https://www.zoho.com/crm/developer/docs/ | `/websites/zoho_crm_developer_api_v8`, see the skill | `crm` |
| WorkDrive | https://workdrive.zoho.com/apidocs/v1/overview | — | `workdrive` |
| Books | https://www.zoho.com/books/api/v3/introduction/ | `/websites/zoho_books_api_v3` | `books` |
| Inventory | https://www.zoho.com/inventory/api/v1/introduction/ | — | `inventory` |
| Desk | https://desk.zoho.com/DeskAPIDocument | `/websites/desk_zoho_deskapidocument` | `desk` |
| Projects | https://projects.zoho.com/api-docs | `/websites/projects_zoho_api-docs` | no official spec found |
| Creator | https://www.zoho.com/creator/help/api/v2.1/ | — | no official spec found |
| Analytics | https://www.zoho.com/analytics/api/v2/ | — | a spec exists (github.com/zoho/analytics-oas), not installed |
| People | https://www.zoho.com/people/api/overview.html | — | no official spec found |

Other services with an official spec that zoho-studio does not install: Mail, Vani, Show, Lens, Assist (`github.com/zoho/<name>-oas`), Invoice, Billing, Expense, Cliq (an `openapi-all.zip` on the API pages). Bigin and Recruit have empty spec repositories.

A service missing here: search context7 by its name, then its site's developer or API pages. Its scopes, its domain on `zohoapis` and its error format are what to find first.
