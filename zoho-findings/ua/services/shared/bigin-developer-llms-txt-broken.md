---
title: Сторінки з llms.txt Bigin для розробників відповідають 404
service: shared
type: bug
status: current
observed: 2026-12-11
checked: 2026-12-11
source: ZS-95, вибірка сторінок з індексу
---

# Сторінки з llms.txt Bigin для розробників відповідають 404

## Що відбувається

`https://www.zoho.com/bigin/developer/llms.txt` (той самий файл на `www.bigin.com`) відповідає 200 і перелічує 255 рядків тем: API v2, bulk, notifications, toppings. Усі 10 перевірених `.md`-адрес з нього відповідають 404, наприклад `https://www.bigin.com/docs/apis/api-limits.md`.

## Обхідний шлях

HTML-документація Bigin. Тому цей індекс не взято в довідку плагіна.
