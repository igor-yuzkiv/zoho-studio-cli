# Deluge-функції

## Basics

- Функція CRM має категорію, яка визначає тип повернення і де її можна викликати; оголошення, категорії і те, як Zoho поводиться з кодом, — у `zoho-studio instructions z-crm:functions`.
- HTTP-виклики йдуть через `invokeurl` з іменованим конекшеном; значення `connection:` — рядковий літерал, а не змінна. Конекшени та їхні скоупи — [zoho-platform.md](zoho-platform.md).
- Записи читаються й пишуться задачами `zoho.crm.*`; запис через API запускає правила workflow, лише коли сам їх просить (`trigger`).

## Sources

- context7 `/websites/zoho_deluge_help` — вбудовані функції, задачі `zoho.crm.*`, `invokeurl`.
- Без context7 — https://www.zoho.com/deluge/help/.
- Щоб спробувати код, `z-crm:functions:run` виконує його в організації по-справжньому.
