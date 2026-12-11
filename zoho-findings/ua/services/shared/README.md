# Спільне для сервісів Zoho

- [llms-txt-root-index-incomplete.md](llms-txt-root-index-incomplete.md) — кореневий `zoho.com/llms.txt` перелічує не всі файли `llms.txt`.
- [llms-txt-no-date.md](llms-txt-no-date.md) — у файлах `llms.txt` немає дати чи версії; змінився файл чи ні, видно з `ETag`.
- [llms-txt-same-on-every-data-center.md](llms-txt-same-on-every-data-center.md) — `llms.txt` на доменах дата-центрів ті самі, що на `www.zoho.com`.
- [bigin-developer-llms-txt-broken.md](bigin-developer-llms-txt-broken.md) — `.md`-сторінки з llms.txt Bigin для розробників відповідають 404.
- [connection-holds-one-service-scopes.md](connection-holds-one-service-scopes.md) — один connection вміщає scopes лише одного сервісу
- [api-spec-error-codes-per-service.md](api-spec-error-codes-per-service.md) — CRM, WorkDrive і Desk записують коди помилок у специфікаціях трьома різними способами
- [api-spec-one-endpoint-several-operations.md](api-spec-one-endpoint-several-operations.md) — один endpoint описано кількома операціями (WorkDrive `POST /api/v1/files`)
- [api-spec-zip-archives-no-version.md](api-spec-zip-archives-no-version.md) — zip-архіви Books та Inventory без версії чи дати; сервер дає ETag і Last-Modified
