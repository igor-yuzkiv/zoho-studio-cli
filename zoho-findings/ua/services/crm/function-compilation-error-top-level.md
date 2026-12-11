---
title: Помилки компіляції приходять на верхньому рівні з рядком і позицією
service: crm
type: undocumented
status: current
observed: 2026-10-18
checked: 2026-12-11
source: ZS-79, sandbox-організація (EU), проба
code: packages/zoho-crm/src/entities/function/api/function-request.error.ts
---

# Помилки компіляції приходять на верхньому рівні з рядком і позицією

## Що відбувається

`400 { "code": "COMPILATION_ERROR", "message": "function have compilation errors",
"details": { "param_name": "code", "errors": [{ "line": 3, "index": 0, "message": "The syntax is
incorrect. Please check the format." }] } }` — не всередині списку `functions`.

## Що каже документація

Відповідь "contains the line number, character position, and compilation error message"
(update-function), без опису форми.

## У нашому коді

`toFunctionRequestError` читає помилку з `functions[0]` або з верхнього рівня і перелічує кожну
помилку компіляції з рядком і позицією.
