---
title: Імʼя в оголошенні функції порівнюється без урахування регістру
service: crm
type: docs-mismatch
status: current
observed: 2026-10-18
checked: 2026-12-11
source: ZS-79, sandbox-організація (EU), проба
code: packages/zoho-crm/src/entities/function/function-source.utils.ts
---

# Імʼя в оголошенні функції порівнюється без урахування регістру

## Що відбувається

`zsProbeCamel`, оголошена як `standalone.zsProbeCamel()`, і `zsProbeLower`, оголошена як
`standalone.zsprobelower()`, обидві створилися; `zs-probe-dash`, оголошена як
`standalone.zs_probe_dash()`, теж створилася.

## Що каже документація

Оголошення — це категорія та імʼя в нижньому регістрі з пробілами, заміненими на підкреслення
(create-function, Note під Input JSON); власний приклад документації використовує camel case.

## У нашому коді

`buildFunctionStub` переводить обидві частини в нижній регістр і замінює пробіли та `-` на `_`;
`hasFunctionDeclaration` порівнює без урахування регістру, а Import попереджає, коли код не
збігається.
