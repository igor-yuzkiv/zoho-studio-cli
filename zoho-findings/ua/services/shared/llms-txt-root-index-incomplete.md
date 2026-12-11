---
title: Кореневий llms.txt Zoho перелічує не всі файли llms.txt
service: shared
type: undocumented
status: current
observed: 2026-12-11
checked: 2026-12-11
source: ZS-95, перебір адрес на www.zoho.com і доменах Zoho
---

# Кореневий llms.txt Zoho перелічує не всі файли llms.txt

## Що відбувається

`https://www.zoho.com/llms.txt` посилається на 127 файлів `llms.txt`, і всі вони відповідають 200. Поза ним знайшлося щонайменше 15 робочих файлів, серед них `zoho.com/bigin/developer/llms.txt`, `docs.catalyst.zoho.com/llms.txt` (з `/en/llms-full.txt`), `zoho.com/inventory/llms.txt`, `zoho.com/invoice/llms.txt`, `zoho.com/billing/llms.txt`, `zoho.com/cliq/help/llms.txt` і довідка Books за регіонами (`/us/books/help/llms.txt` тощо).

Шукали вгадуванням шляхів, а не обходом сайту, тож файлів поза індексом, імовірно, більше.

**Припущення:** нові файли до кореня не додаються автоматично — Last-Modified кореня 2026-11-11, а частина файлів поза ним новіша.

## Що каже документація

Не задокументовано: анонсу чи переліку файлів від Zoho не знайдено, крім статті Desk про llms.txt у довідкових центрах.

## Обхідний шлях

Шукати `llms.txt` розділу за вмістом: `zoho.com/<service>/llms.txt`, `/<service>/api/llms.txt`, `/<service>/developer/llms.txt`, `/<service>/help/llms.txt`. Перелік знайденого — `ua/inventory/llms-txt.md`.
