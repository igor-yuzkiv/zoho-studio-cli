import { computed, type Ref } from 'vue'

import { useRouteQuery } from './useRouteQuery'

/**
 * The selected item and tab of a list screen, kept in the address (`?path=…&tab=…`). Without a
 * valid selection the first item shows, and a tab the item lacks falls back to its first tab;
 * neither fallback is written to the address, so switching items keeps the tab you chose.
 */
export function useListSelection<TItem, TTab extends string>(
    items: Ref<TItem[]>,
    keyOf: (item: TItem) => string,
    tabsOf: (item: TItem | null) => { id: TTab; label: string; count?: number }[],
    { matches }: { matches?: (item: TItem, requested: string) => boolean } = {}
) {
    // Replaced rather than pushed: walking a list with the arrow keys must not fill the history.
    const requestedKey = useRouteQuery('path')
    const requestedTab = useRouteQuery('tab')

    const selected = computed<TItem | null>(() => {
        const requested = requestedKey.value
        const match =
            requested === null
                ? undefined
                : items.value.find((item) => keyOf(item) === requested || (matches?.(item, requested) ?? false))

        return match ?? items.value[0] ?? null
    })

    const tabs = computed(() => tabsOf(selected.value))
    const tab = computed<TTab>({
        get: () => {
            const available = tabs.value
            return (available.find(({ id }) => id === requestedTab.value) ?? available[0])?.id as TTab
        },
        set: (value) => (requestedTab.value = value),
    })

    function select(item: TItem) {
        requestedKey.value = keyOf(item)
    }

    const selectedKey = computed(() => (selected.value ? keyOf(selected.value) : null))

    return { selected, selectedKey, select, tab, tabs }
}
