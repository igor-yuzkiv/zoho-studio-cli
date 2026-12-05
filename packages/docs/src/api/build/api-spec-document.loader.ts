import { statSync } from 'node:fs'
import { dirname, join, normalize } from 'node:path'

type SpecNode = Record<string, unknown>

const documents = new Map<string, unknown>()

/** Parsed once per version of the file: a spec updated while the process runs is read again. */
export async function loadSpecDocument(filePath: string): Promise<unknown> {
    const { size, mtimeMs } = statSync(filePath)
    const key = `${filePath}:${size}:${mtimeMs}`

    if (!documents.has(key)) {
        const text = await Bun.file(filePath).text()
        documents.set(key, filePath.endsWith('.json') ? JSON.parse(text) : Bun.YAML.parse(text))
    }

    return documents.get(key)
}

function isNode(value: unknown): value is SpecNode {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export interface ResolvedNode {
    node: SpecNode
    file: string
}

/**
 * Follows `$ref` until a plain node, also into other files (Desk keeps shared answers in Common.json).
 * A reference that comes back to itself resolves to an empty node instead of looping.
 */
export async function resolveSpecNode(value: unknown, file: string, seen: Set<string> = new Set()): Promise<ResolvedNode> {
    let node = value
    let currentFile = file

    while (isNode(node) && typeof node.$ref === 'string') {
        const [target = '', pointer = ''] = node.$ref.split('#')
        if (target) currentFile = normalize(join(dirname(currentFile), target))

        const key = `${currentFile}#${pointer}`
        if (seen.has(key)) return { node: {}, file: currentFile }
        seen.add(key)

        node = await loadSpecDocument(currentFile)
        for (const part of pointer.split('/').filter(Boolean)) {
            node = isNode(node) ? node[decodeURIComponent(part).replace(/~1/g, '/').replace(/~0/g, '~')] : undefined
        }
    }

    return { node: isNode(node) ? node : {}, file: currentFile }
}

export function asNode(value: unknown): SpecNode {
    return isNode(value) ? value : {}
}

export function asList(value: unknown): unknown[] {
    return Array.isArray(value) ? value : []
}

export function asText(value: unknown): string {
    return typeof value === 'string' ? value : ''
}
