/** A blueprint as Zoho returns it — the named fields are the ones the CLI relies on. */
export interface ZohoBlueprint {
    id: string
    name: string
    module?: {
        api_name?: string
        id?: string
        [field: string]: unknown
    }
    transitions?: ZohoBlueprintTransition[]
    [field: string]: unknown
}

/** A blueprint transition; the full record carries its owners, criteria, inputs and actions. */
export interface ZohoBlueprintTransition {
    id: string
    name?: string
    [field: string]: unknown
}
