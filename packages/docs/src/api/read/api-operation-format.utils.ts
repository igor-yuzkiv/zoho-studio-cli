import type { ApiOperationCard, ApiOperationEntry, ApiOperationField } from '../api-docs.types'

const lineSummaryLength = 120

function short(text: string, length: number): string {
    return text.length > length ? `${text.slice(0, length - 1)}…` : text
}

function traits(field: ApiOperationField): string {
    const parts = [field.type, field.required ? 'required' : ''].filter(Boolean)
    return parts.length ? ` (${parts.join(', ')})` : ''
}

function formatFields(fields: ApiOperationField[], indent: string): string[] {
    return fields.flatMap((field) => [
        `${indent}- ${field.name}${traits(field)}${field.enum ? ` one of ${field.enum.map(String).join(', ')}` : ''}${field.description ? ` — ${field.description}` : ''}`,
        ...formatFields(field.fields, `${indent}  `),
    ])
}

export function formatApiOperationCard(card: ApiOperationCard): string {
    const lines = [`# ${card.method} ${card.path}`, `${card.service} · ${card.operationId}`, `Scopes: ${card.scopes.join(', ') || 'not stated in the spec'}`]
    if (card.description) lines.push('', card.description)

    if (card.parameters.length) {
        lines.push('', 'Parameters:')
        for (const parameter of card.parameters) {
            lines.push(`  - ${parameter.name} (${parameter.in}${parameter.required ? ', required' : ''})${parameter.description ? ` — ${parameter.description}` : ''}`)
        }
    }

    for (const { contentType, fields } of card.body) lines.push('', `Body (${contentType}):`, ...formatFields(fields, '  '))

    lines.push('', 'Responses:')
    for (const response of card.responses) {
        lines.push(`  ${response.status} ${response.description}`)
        for (const code of response.codes) lines.push(`      ${code}`)
    }

    if (card.markdownPath) lines.push('', `Full schemas: ${card.markdownPath}`)
    return lines.join('\n')
}

export function formatApiOperationLine(entry: ApiOperationEntry): string {
    return `${entry.service}  ${entry.operationId}  ${entry.method} ${entry.path}  [${entry.scopes.join(', ')}]${entry.summary ? `  — ${short(entry.summary, lineSummaryLength)}` : ''}`
}
