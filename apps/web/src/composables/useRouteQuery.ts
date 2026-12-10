import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

/**
 * A query parameter as a read-write value, so the selected item and the tab live in the address:
 * a reload or Back returns to the same place. Writing replaces the history entry for a tab and
 * pushes one for a new selection, so Back walks through the items you opened.
 */
export function useRouteQuery(name: string, { push = false }: { push?: boolean } = {}) {
    const route = useRoute()
    const router = useRouter()

    return computed<string | null>({
        get: () => {
            const value = route.query[name]
            return typeof value === 'string' ? value : null
        },
        set: (value) => {
            if ((route.query[name] ?? null) === value) return
            const query = { ...route.query, [name]: value ?? undefined }
            void (push ? router.push({ query }) : router.replace({ query }))
        },
    })
}
