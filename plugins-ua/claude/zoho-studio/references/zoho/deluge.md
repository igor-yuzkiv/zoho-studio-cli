# Deluge-функції

## Basics

- Функція CRM має категорію, яка визначає тип повернення і де її можна викликати.
- HTTP-виклики йдуть через `invokeurl` з іменованим конекшеном; значення `connection:` — рядковий літерал, а не змінна. Конекшени та їхні скоупи — [platform.md](platform.md).
- Записи читаються й пишуться задачами `zoho.crm.*`; запис через API запускає правила workflow, лише коли сам їх просить (`trigger`).

## Sources

- context7 `/websites/zoho_deluge_help` — вбудовані функції, задачі `zoho.crm.*`, `invokeurl`.
- Без context7 — https://www.zoho.com/deluge/llms.txt, індекс цих сторінок у Markdown ([llms-txt.md](llms-txt.md)); самі сторінки — https://www.zoho.com/deluge/help/.
