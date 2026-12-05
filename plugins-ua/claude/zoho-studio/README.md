# Плагін zoho-studio

Плагін Claude Code для ШІ-агентів, що працюють у проєктах zoho-studio. Його скіли покривають процес роботи з людиною і знання про Zoho, яких немає в коді CLI; що вміє сам CLI, агент бере з `zoho-studio instructions` встановленої версії.

- `skills/` — скіли, по одній папці на скіл, викликаються як `/zoho-studio:<skill>`. Скіл одного сервісу Zoho має його префікс (`crm-`); спільні — без префікса.
- `references/` — знання про Zoho і спільне для скілів: `zoho/` — спільне для всіх сервісів Zoho, папка на кожен сервіс (`crm/`) і `dependencies.md` — що потрібно плагіну на машині.

Як пишуться скіли: `.claude/rules/skills.md` у репозиторії. Як встановити плагін: `docs/ua/guides/claude-code-plugin.md`.

## Встановлення

З клону репозиторію zoho-studio:

```bash
claude plugin marketplace add <path to the clone>
claude plugin install zoho-studio@zoho-studio
```
