---
title: Віджет відкривається з *.zappsusercontent.<dc>, а домен API залежить від дата-центру
service: crm
type: undocumented
status: needs-recheck
observed: 2026-11-28
checked: 2026-11-28
source: ZO-TL-2, EU sandbox-організація, перше розгортання віджета, запакованого `zet`
---

# Віджет відкривається з *.zappsusercontent.<dc>, а домен API залежить від дата-центру

## Що відбувається

Zoho CRM відкриває віджет з `https://<uuid>.zappsusercontent.<dc>/…` (`.eu` для EU-організації; файли client script тієї самої організації теж віддаються з `*.zappsusercontent.eu`). Віджет, що викликав `https://www.zohoapis.com` через connection у цій організації, отримав `invalid oauth token`; з доменом, взятим з власного хоста (`zappsusercontent.eu` → `www.zohoapis.eu`), той самий виклик спрацював.

**Припущення:** суфікс після `zappsusercontent.` — це домен дата-центру для кожного дата-центру (`com`, `eu`, `in`, `com.au`, …).

## Що каже документація

Не описано; документація віджетів дає приклади API на `www.zohoapis.com`.

## Що перевірити

Хост розгорнутого віджета в організації не з EU (наприклад, US чи IN) і чи `www.zohoapis.<суфікс>` там спрацьовує.

## У нашому коді

Поки нічого; ZO-23 дозволяє сценарію віддавати віджет з такого хоста. Правило вже є в довідці плагіна `references/zoho/platform.md`.
