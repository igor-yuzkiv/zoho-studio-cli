export interface SdkParam {
    name: string
    type: string
    description: string
}

export interface SdkMethod {
    name: string
    // published: a JSDoc block, the source of Zoho's docs site; comment: a plain block comment;
    // none: no description.
    kind: 'published' | 'comment' | 'none'
    description: string
    params: SdkParam[]
    returns?: { type: string; description: string }
    file: string
    line: number
}

export type SdkMethodStatus = 'documented' | 'source-only' | 'verified'

export interface SdkMethodNotes {
    status?: SdkMethodStatus
    docs?: string
    note?: { en: string; ua: string }
}

export interface SdkNotes {
    repository: string
    tag: string
    /** The pages of the widget docs for this version, as the site's sitemap lists them. */
    docsPages: string[]
    methods: Record<string, SdkMethodNotes>
}

export type ReferenceLanguage = 'en' | 'ua'

const commentBlock = /\/\*\*?([\s\S]*?)\*\//g
const methodDefinition = /^\s*([A-Za-z_$][\w$]*)\s*:\s*(?:async\s+)?function\b/

function lineAt(text: string, index: number): number {
    return text.slice(0, index).split('\n').length
}

function tagValue(block: string, tag: string): string | undefined {
    return new RegExp(`@${tag}[ \\t]*([^\\n]*)`).exec(block)?.[1]?.trim()
}

function descriptionOf(block: string): string {
    const match = /@description[ \t]*([^\n]*)/.exec(block)
    return match?.[1]?.trim() ?? ''
}

function paramsOf(block: string): SdkParam[] {
    return [...block.matchAll(/@param\s+\{([^}]*)\}\s+(\[[^\]]*\]|\S+)\s*(?:-\s*)?([^\n]*)/g)].map(match => ({
        type: match[1] ?? '',
        name: match[2] ?? '',
        description: (match[3] ?? '').trim(),
    }))
}

function returnsOf(block: string): SdkMethod['returns'] {
    const match = /@returns?\s+\{([^}]*)\}[ \t]*([^\n]*)/.exec(block)
    return match ? { type: match[1] ?? '', description: (match[2] ?? '').trim() } : undefined
}

function stripStars(raw: string): string {
    return raw
        .split('\n')
        .map(line => line.replace(/^\s*\*\s?/, ''))
        .join('\n')
}

/** Line numbers (1-based) that lie inside a block comment. */
function commentedLines(text: string): Set<number> {
    const commented = new Set<number>()
    for (const match of text.matchAll(commentBlock)) {
        const first = lineAt(text, match.index ?? 0)
        const last = lineAt(text, (match.index ?? 0) + match[0].length)
        for (let line = first; line <= last; line++) commented.add(line)
    }
    return commented
}

/** The first `name: function` outside comments from `fromLine` (0-based) on, with its 1-based line. */
function nextDefinition(
    lines: string[],
    fromLine: number,
    commented: Set<number>,
): { name: string; line: number } | undefined {
    for (let index = fromLine; index < lines.length; index++) {
        if (commented.has(index + 1)) continue
        const name = methodDefinition.exec(lines[index] ?? '')?.[1]
        if (name) return { name, line: index + 1 }
    }
    return undefined
}

const blockOpener = /^\s*(?:var\s+)?([A-Za-z_$][\w$]*)\s*[:=]/

/**
 * The names of the blocks that enclose a line, read upwards by counting braces: `ZOHO.CRM.ACTION`.
 * Braces inside strings and comments are not told apart, which the SDK source does not need.
 */
function enclosingPath(lines: string[], index: number): string {
    const path: string[] = []
    let depth = 0
    for (let current = index - 1; current >= 0; current--) {
        const line = lines[current] ?? ''
        for (const char of [...line].reverse()) {
            if (char === '}') depth++
            else if (char === '{') depth--
        }
        if (depth < 0) {
            const name = blockOpener.exec(line)?.[1]
            if (name && name !== 'return') path.unshift(name)
            depth = 0
        }
    }
    return path.join('.')
}

/**
 * Reads the methods of the Zoho Embedded App SDK from one of its source files: those documented
 * with `@function` + `@memberof` or `@callback`, and every `name: function` left without JSDoc,
 * named by the object keys around it.
 */
export function parseSdkSource(text: string, file: string): SdkMethod[] {
    const lines = text.split('\n')
    const methods: SdkMethod[] = []
    const documentedLines = new Set<number>()
    const commented = commentedLines(text)

    for (const match of text.matchAll(commentBlock)) {
        const block = stripStars(match[1] ?? '')
        const endLine = lineAt(text, (match.index ?? 0) + match[0].length)
        const callback = tagValue(block, 'callback')
        const isFunction = /@function\b/.test(block)
        if (!callback && !isFunction) continue

        let name: string
        let line: number
        if (callback) {
            name = callback
            line = lineAt(text, match.index ?? 0)
        } else {
            // A named block with no definition of that name after it describes code that is
            // commented out in the SDK (createUser, revokeConnector), which the SDK does not have.
            const definition = nextDefinition(lines, endLine, commented)
            const shortName = tagValue(block, 'function') || definition?.name
            if (!definition || definition.name !== shortName) continue
            const namespace = tagValue(block, 'memberof') || enclosingPath(lines, definition.line - 1)
            name = namespace ? `${namespace}.${shortName}` : shortName
            line = definition.line
            documentedLines.add(line)
        }

        methods.push({
            name,
            kind: match[0].startsWith('/**') ? 'published' : 'comment',
            description: descriptionOf(block),
            params: paramsOf(block),
            returns: returnsOf(block),
            file,
            line,
        })
    }

    lines.forEach((content, index) => {
        const shortName = methodDefinition.exec(content)?.[1]
        const line = index + 1
        if (!shortName || documentedLines.has(line) || commented.has(line)) return
        const namespace = enclosingPath(lines, index)
        methods.push({
            name: namespace ? `${namespace}.${shortName}` : shortName,
            kind: 'none',
            description: '',
            params: [],
            file,
            line,
        })
    })

    return methods.sort((left, right) => left.line - right.line)
}

const labels = {
    en: {
        title: 'Zoho Embedded App SDK — methods',
        generated: (tag: string, repository: string) =>
            `Generated from the source of [${repository}](https://github.com/${repository}) at tag \`${tag}\` by \`scripts/sdk-reference.ts\`. Do not edit by hand: statuses and notes live in \`scripts/sdk-reference.notes.json\`.`,
        statuses:
            'Status: `documented` — on Zoho\'s docs site (zohocrm.dev): a JSDoc block, from which the site is generated, in a namespace that has a page there; `source-only` — in the SDK source only, not on the site, possibly internal; `verified` — checked in a real Zoho CRM.',
        returns: 'Returns',
        note: 'Note',
        noDescription: 'No description in the source.',
    },
    ua: {
        title: 'Zoho Embedded App SDK — методи',
        generated: (tag: string, repository: string) =>
            `Згенеровано з коду [${repository}](https://github.com/${repository}) на тезі \`${tag}\` скриптом \`scripts/sdk-reference.ts\`. Не редагуй вручну: статуси й нотатки лежать у \`scripts/sdk-reference.notes.json\`.`,
        statuses:
            'Статус: `documented` — є на сайті документації Zoho (zohocrm.dev): блок JSDoc, з якого згенеровано сайт, у просторі імен, що має там сторінку; `source-only` — є лише в коді SDK, на сайті немає, можливо, внутрішній; `verified` — перевірено в реальній Zoho CRM.',
        returns: 'Повертає',
        note: 'Нотатка',
        noDescription: 'У коді немає опису.',
    },
} as const

/**
 * Zoho's docs site is generated from the SDK's JSDoc, one page per namespace (`ZOHO_CRM_API`,
 * `ZDK_Client`, `zrc`) with an anchor per method. A namespace without a page in `docsPages` is
 * not on the site, whatever JSDoc it has.
 */
function docsUrl(name: string, notes: SdkNotes): string | undefined {
    const namespace = namespaceOf(name)
    const page = namespace.replaceAll('.', '_')
    if (!notes.docsPages.includes(page)) return undefined
    const base = `https://www.zohocrm.dev/explore/widgets/v${notes.tag}/${page}`
    return namespace === 'zrc' ? base : `${base}#${name.slice(namespace.length + 1)}`
}

function namespaceOf(name: string): string {
    return name.split('.').slice(0, -1).join('.') || name
}

function signatureOf(method: SdkMethod): string {
    const topLevel = method.params.filter(param => !param.name.replace(/^\[/, '').includes('.'))
    return `${method.name}(${topLevel.map(param => param.name).join(', ')})`
}

function renderMethod(method: SdkMethod, notes: SdkNotes, language: ReferenceLanguage): string {
    const methodNotes = notes.methods[method.name]
    const docs = methodNotes?.docs ?? (method.kind === 'published' ? docsUrl(method.name, notes) : undefined)
    const status = methodNotes?.status ?? (docs ? 'documented' : 'source-only')
    const links = [`[source](https://github.com/${notes.repository}/blob/${notes.tag}/${method.file}#L${method.line})`]
    if (docs) links.push(`[docs](${docs})`)

    const head = `- **\`${signatureOf(method)}\`** — \`${status}\` · ${links.join(' · ')}${method.description ? ` — ${method.description}` : ''}`
    const details = method.params.map(param => `  - \`${param.name}\` ${param.type}${param.description ? ` — ${param.description}` : ''}`)
    if (method.returns) {
        details.push(`  - ${labels[language].returns}: ${method.returns.type}${method.returns.description ? ` — ${method.returns.description}` : ''}`)
    }
    if (method.kind === 'none') details.push(`  - ${labels[language].noDescription}`)
    if (methodNotes?.note) details.push(`  - ${labels[language].note}: ${methodNotes.note[language]}`)
    return [head, ...details].join('\n')
}

export function renderSdkReference(methods: SdkMethod[], notes: SdkNotes, language: ReferenceLanguage): string {
    const text = labels[language]
    const sections = new Map<string, SdkMethod[]>()
    for (const method of methods) {
        const namespace = namespaceOf(method.name)
        sections.set(namespace, [...(sections.get(namespace) ?? []), method])
    }

    const body = [...sections].map(
        ([namespace, members]) => `## \`${namespace}\`\n\n${members.map(member => renderMethod(member, notes, language)).join('\n')}`,
    )
    return [`# ${text.title}`, text.generated(notes.tag, notes.repository), text.statuses, ...body].join('\n\n') + '\n'
}
