# Zoho's llms.txt indexes

Zoho publishes `llms.txt` files: indexes of a documentation section that link every page of it as Markdown (`.md`). A `.md` page reads cleaner than the HTML one and has the same content, so without context7 an `llms.txt` is the shortest way to the right page of the documentation.

## How to use one

1. Fetch the section's `llms.txt` from the table below and find the page by its title or address: ask for the links on your topic rather than reading the whole index.
2. Fetch that page's `.md` address as it stands in the index.
3. Name the `.md` page as the source.

- The CRM index is one flat list of about 3,500 pages. It repeats each API page for every version from v2 to v8, and the SDK pages for every language: take the API pages under `/api/v8/`, and the SDK of the language you need.
- The files carry no date or version. The copies on other data centers' domains (`zoho.eu`, `zoho.in`, …) are the same files: use the `www.zoho.com` address.

## Indexes

| Section | `llms.txt` | What it covers |
|---|---|---|
| Deluge | https://www.zoho.com/deluge/llms.txt | built-in functions by data type, `zoho.<service>.*` integration tasks by service, data types, `invokeurl` |
| CRM developer docs | https://www.zoho.com/crm/developer/llms.txt | the REST API v2–v8, COQL, Client Script, functions, Circuits, Signals, the ZDK CLI, the SDKs; of widgets only the introductory pages, with no reference of the widget SDK methods |
| Creator REST API v2.1 | https://www.zoho.com/creator/help/api/v2.1/llms.txt | records, bulk read and insert, forms, reports, metadata, limits |
| Desk | https://www.zoho.com/desk/llms.txt | the product pages together with the developer section (`/desk/developers/…`) |
| Sign REST API | https://www.zoho.com/sign/api/llms.txt | documents, document requests, folders, document types, limits |
| Recruit developer guide | https://www.zoho.com/recruit/developer-guide/llms.txt | the REST API: OAuth tokens, records, bulk read and write |

A service missing here: try `https://www.zoho.com/<service>/llms.txt` and its API or developer section, then the documentation address in [platform.md](platform.md). Most of the other `llms.txt` files on zoho.com index product and marketing pages, not developer documentation.
