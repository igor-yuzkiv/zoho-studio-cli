---
title: Один connection не вміщає scopes двох сервісів
service: shared
type: limitation
status: needs-recheck
observed: 2026-11-28
checked: 2026-11-28
source: ZO-TL-2, EU sandbox-організація, створення connection для віджета, що викликає і Zoho CRM, і Zoho WorkDrive
---

# Один connection не вміщає scopes двох сервісів

## Що відбувається

Форма connection у Zoho CRM приймає scopes одного сервісу; connection зі scopes CRM і WorkDrive разом створити не вдалося. Два connections, по одному на сервіс, спрацювали.

## Що каже документація

Не описано.

## Що перевірити

У формі connection Zoho CRM — чи можна вибрати scopes двох сервісів (наприклад, CRM і WorkDrive) в одному connection.

## У нашому коді

Поки нічого; правило є в довідці плагіна `references/zoho/platform.md` («One connection authorizes one service»).
