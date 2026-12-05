import { existsSync } from 'node:fs'
import { dirname, join, normalize } from 'node:path'

import { asList, asNode, asText, loadSpecDocument, resolveSpecNode } from './api-spec-document.loader'
import { findApiSpecService, resolveApiSpecPath, resolveApiSpecsPath } from './api-specs.config'
import type { ApiOperationCard, ApiOperationEntry, ApiOperationField, ApiOperationResponse } from './api-specs.types'

/** Request bodies go two levels deep: the top fields and the fields inside them — enough to write the call, short enough to read at once. */
const bodyDepth = 1
const textLength = 160
const errorCodeKeys = new Set(['code', 'errorCode', 'error_code'])

function short(text: string, length = textLength): string {
    const line = (text.split('\n').find((candidate) => candidate.trim()) ?? '').trim()
    return line.length > length ? `${line.slice(0, length - 1)}…` : line
}

function typeOf(schema: Record<string, unknown>): string {
    const type = schema.type
    if (Array.isArray(type)) return type.join('|')
    if (typeof type === 'string') return type === 'array' ? `array of ${typeOf(asNode(schema.items)) || 'object'}` : type
    return schema.properties ? 'object' : ''
}

/** The same schema reached from different files gives the same key: the file it lives in and its pointer. */
function referenceKey(value: unknown, file: string): string | undefined {
    const ref = asNode(value).$ref
    if (typeof ref !== 'string') return undefined
    const [target = '', pointer = ''] = ref.split('#')
    return `${target ? normalize(join(dirname(file), target)) : file}#${pointer}`
}

async function fieldsOf(value: unknown, file: string, depth: number, seen: Set<string>): Promise<ApiOperationField[]> {
    // A schema that includes itself through allOf/oneOf/anyOf would otherwise recurse without end.
    const reference = referenceKey(value, file)
    if (reference && seen.has(reference)) return []
    if (reference) seen = new Set([...seen, reference])

    let { node: schema, file: schemaFile } = await resolveSpecNode(value, file)
    while (schema.type === 'array' || (schema.items && !schema.properties)) {
        ;({ node: schema, file: schemaFile } = await resolveSpecNode(schema.items, schemaFile))
    }

    const fields: ApiOperationField[] = []
    for (const combined of ['allOf', 'oneOf', 'anyOf']) {
        for (const part of asList(schema[combined])) fields.push(...(await fieldsOf(part, schemaFile, depth, seen)))
    }

    const required = new Set(asList(schema.required).map(String))
    for (const [name, property] of Object.entries(asNode(schema.properties))) {
        const { node, file: propertyFile } = await resolveSpecNode(property, schemaFile)
        fields.push({
            name,
            type: typeOf(node),
            required: required.has(name),
            description: short(asText(node.description)),
            ...(Array.isArray(node.enum) ? { enum: node.enum.slice(0, 12) } : {}),
            fields: depth > 0 ? await fieldsOf(node, propertyFile, depth - 1, seen) : [],
        })
    }

    return fields
}

/** Codes found in an example answer: `{ "code": "INVALID_DATA" }` at any depth. */
function codesInValue(value: unknown, codes: Set<string>): void {
    if (Array.isArray(value)) return value.forEach((item) => codesInValue(item, codes))
    if (typeof value !== 'object' || value === null) return
    for (const [key, item] of Object.entries(value)) {
        if (errorCodeKeys.has(key) && typeof item === 'string' && /^[A-Z][A-Z0-9_]+$/.test(item)) codes.add(item)
        else codesInValue(item, codes)
    }
}

/** Codes listed as an enum of the answer's error-code field, as Desk's shared error schema does. */
async function codesInSchema(value: unknown, file: string, codes: Set<string>, depth = 3): Promise<void> {
    if (depth < 0) return
    const { node: schema, file: schemaFile } = await resolveSpecNode(value, file)
    for (const combined of ['allOf', 'oneOf', 'anyOf']) {
        for (const part of asList(schema[combined])) await codesInSchema(part, schemaFile, codes, depth)
    }
    if (schema.items) await codesInSchema(schema.items, schemaFile, codes, depth - 1)
    for (const [name, property] of Object.entries(asNode(schema.properties))) {
        const { node, file: propertyFile } = await resolveSpecNode(property, schemaFile)
        if (errorCodeKeys.has(name) && Array.isArray(node.enum)) node.enum.forEach((code) => codes.add(String(code)))
        else await codesInSchema(node, propertyFile, codes, depth - 1)
    }
}

async function responseOf(status: string, value: unknown, file: string): Promise<ApiOperationResponse> {
    const { node: response, file: responseFile } = await resolveSpecNode(value, file)
    const codes = new Set<string>()

    for (const media of Object.values(asNode(response.content))) {
        const content = asNode(media)
        if (content.example !== undefined) codesInValue(content.example, codes)

        for (const [name, example] of Object.entries(asNode(content.examples))) {
            const { node } = await resolveSpecNode(example, responseFile)
            // WorkDrive names each error example by its code and puts the meaning in summary, with no value.
            if (node.value === undefined && typeof node.summary === 'string') codes.add(`${name} ${node.summary}`)
            else codesInValue(node.value, codes)
        }

        if (!status.startsWith('2')) await codesInSchema(content.schema, responseFile, codes)
    }

    return { status, description: short(asText(response.description)), codes: [...codes] }
}

export async function buildApiOperationCard(entry: ApiOperationEntry, specsPath = resolveApiSpecsPath()): Promise<ApiOperationCard> {
    const service = findApiSpecService(entry.service)
    if (!service) throw new Error(`Unknown service "${entry.service}".`)

    const specPath = resolveApiSpecPath(service, specsPath)
    const filePath = join(specPath, entry.file)
    const document = asNode(await loadSpecDocument(filePath))
    const { node: pathItem, file: pathFile } = await resolveSpecNode(asNode(document.paths)[entry.path], filePath)
    const operation = asNode(pathItem[entry.method.toLowerCase()])

    const parameters = []
    for (const parameter of [...asList(pathItem.parameters), ...asList(operation.parameters)]) {
        const { node } = await resolveSpecNode(parameter, pathFile)
        parameters.push({ name: asText(node.name), in: asText(node.in), required: node.required === true, description: short(asText(node.description)) })
    }

    const body = []
    const { node: requestBody, file: bodyFile } = await resolveSpecNode(operation.requestBody, pathFile)
    for (const [contentType, media] of Object.entries(asNode(requestBody.content))) {
        body.push({ contentType, fields: await fieldsOf(asNode(media).schema, bodyFile, bodyDepth, new Set()) })
    }

    const responses = []
    for (const [status, response] of Object.entries(asNode(operation.responses))) responses.push(await responseOf(status, response, pathFile))

    const markdownPath = join(dirname(filePath), 'operations', entry.operationId, 'operation.md')

    return {
        ...entry,
        description: short(asText(operation.description), 400),
        parameters,
        body,
        responses,
        ...(existsSync(markdownPath) ? { markdownPath } : {}),
    }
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
    return `${entry.service}  ${entry.operationId}  ${entry.method} ${entry.path}  [${entry.scopes.join(', ')}]${entry.summary ? `  — ${short(entry.summary, 120)}` : ''}`
}
