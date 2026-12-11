---
title: llms.txt на доменах дата-центрів — ті самі файли
service: shared
type: undocumented
status: current
observed: 2026-12-11
checked: 2026-12-11
source: ZS-95, порівняння відповідей zoho.com, zoho.eu, zoho.in, zoho.com.au, zoho.jp
---

# llms.txt на доменах дата-центрів — ті самі файли

## Що відбувається

Кореневий `llms.txt` на `zoho.eu`, `zoho.in`, `zoho.com.au`, `zoho.jp` і `zohowebstatic.com` збігається з `www.zoho.com` байт у байт. `crm/developer/llms.txt` і `deluge/llms.txt` на eu та in теж однакові, і посилання всередині ведуть на `www.zoho.com`. Регіональні відмінності є лише в Books, і там регіон задається шляхом (`/us/`, `/in/`, `/es-mx/`), а не доменом.

## Обхідний шлях

Використовувати адресу `www.zoho.com` для будь-якого дата-центру.
