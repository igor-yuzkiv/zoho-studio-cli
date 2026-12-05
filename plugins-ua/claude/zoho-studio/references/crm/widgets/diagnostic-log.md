# Журнал діагностики віджета

Що має робити журнал діагностики віджета, яку архітектуру запропонувати, і кілька прикладів. У реальній CRM віджет ламається так, як локальний запуск не показує; з журналом людина відкриває його, копіює текст і вставляє, і причину видно з рядка на виклик, а не з DevTools браузера. Пиши його у фреймворку, структурі й стилі коду самого віджета — приклади показують ідею, а не код для копіювання.

## Requirements

- **Рядок на кожен виклик Zoho**: час, сервіс (`CRM` або назва конекшена), метод SDK або HTTP-метод і шлях, результат — статус або `ok` — і для збою код і текст помилки Zoho.
- **Сире відхилення в рядку помилки**, поруч із розібраним. Форми помилок Zoho не такі, як у документації: `zrc` відхиляє з `{ error, request, response }`, статус — у `response.status`, відповідь Zoho — у `response.data`; методи SDK відхиляють з `{ code, message, details }`; WorkDrive віддає помилки як JSON:API (`errors[0].id`, `errors[0].title`). Розбір, що знає лише одну форму, показує «Unknown error», і тільки сире значення каже, що прийшло.
- **Неперехоплені помилки** (`error` і `unhandledrejection` на `window`) теж ідуть у журнал.
- **Відкривається в задеплоєному віджеті без перезбирання**: кнопка в куті з кількістю помилок і хоткей, наприклад `Ctrl+Shift+D`. Журнал, що потребує окремого режиму збірки, коштує ще однієї збірки, завантаження й перезавантаження в Zoho на кожен погляд.
- **Copy** кладе весь журнал у буфер обміну текстом. В iframe CRM буфер може бути заборонений; тоді покажи текст, щоб його можна було виділити.
- **Без секретів і даних клієнта**: вирізай OAuth-токени з рядків, не пиши тіла запитів і вміст файлів; власний рядок віджета може додати деталь, яка важлива.
- **Обмежений**: останні кілька сотень рядків, лише в пам'яті.

## Architecture to propose

- **Сховище журналу** без UI: `info(text)`, `error(text, cause)`, текст усіх рядків, кількість помилок і підписка на зміни.
- **Обгортки викликів** там, звідки віджет уже викликає Zoho, — у його API-шарі чи сервісах: кожен виклик `zrc` і SDK іде через обгортку, яка пише рядок і прокидає помилку далі. Якщо такого місця у віджеті немає, запропонуй його, а не обгортай виклики в компонентах.
- **Опис помилки**: одна функція, що перетворює будь-яке відхилення на `status code message`; її використовують обгортки і власні повідомлення віджета про помилки, тож людина бачить на екрані й у журналі те саме.
- **Панель** у UI-фреймворку віджета, змонтована один раз у корені, читає сховище.

## Examples

Розбір відхилення будь-якої з форм:

```ts
export function describeError(error: any): string {
    const status = error?.status ?? error?.response?.status
    const body = error?.details ?? error?.response?.data ?? error?.data ?? error
    const code = body?.code ?? body?.errors?.[0]?.id ?? ''
    const message = body?.message ?? body?.errors?.[0]?.title ?? (error instanceof Error ? error.message : '')
    return [status, code, message].filter(Boolean).join(' ') || 'Unknown error'
}
```

Обгортка `zrc`:

```ts
export async function zrcCall(method: 'get' | 'post', path: string, body?: unknown, config?: { connection?: string }) {
    const name = `${config?.connection ?? 'CRM'} ${method.toUpperCase()} ${path}`
    try {
        const response = method === 'get' ? await zrc.get(path, config) : await zrc.post(path, body, config)
        log.info(`${name} → ${response.status}`)
        return response
    } catch (error) {
        log.error(`${name} → failed: ${describeError(error)} | raw ${JSON.stringify(error)}`)
        throw error
    }
}
```

Що вставляє людина:

```text
2026-11-29T12:37:02.041Z CRM GET /crm/v8/settings/variables → 204
2026-11-29T12:37:03.063Z ERROR CRM POST /crm/v8/settings/fields → failed: 400 NOT_SUPPORTED Field creation not supported for the given module | raw {"error":{},"request":{},"response":{"status":400,"data":{"code":"NOT_SUPPORTED",…}}}
```

Перевір журнал перед деплоєм: зроби так, щоб виклик відхилився у формі `zrc`, і подивись, що рядок містить і розібрану, і сиру помилку.
