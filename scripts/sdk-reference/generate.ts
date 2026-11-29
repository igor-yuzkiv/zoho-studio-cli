/**
 * Generates the widget SDK reference of the plugin from the SDK's source at the tag named in
 * notes.json:
 *
 *   git clone https://github.com/zoho/embeddedApp-js-sdk <folder>
 *   bun scripts/sdk-reference/generate.ts <folder>
 *
 * The files are read at the tag through git, so the clone may stay on any branch.
 */
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { parseSdkSource, renderSdkReference, type SdkNotes } from './sdk-reference.utils'

const sourceFiles = ['lib/ZSDK.js', 'lib/ZohoCrmHelper.js']
const referencePath = 'skills/widget-develop/references/embedded-sdk.md'
const repositoryRoot = join(import.meta.dir, '../..')
const outputs = {
    en: join(repositoryRoot, 'plugins/claude/zoho-studio', referencePath),
    ua: join(repositoryRoot, 'plugins-ua/claude/zoho-studio', referencePath),
} as const

const clonePath = process.argv[2]
if (!clonePath) {
    console.error('Usage: bun scripts/sdk-reference/generate.ts <path to a clone of zoho/embeddedApp-js-sdk>')
    process.exit(2)
}

const notes = JSON.parse(await readFile(join(import.meta.dir, 'notes.json'), 'utf8')) as SdkNotes

async function sourceAtTag(file: string): Promise<string> {
    const result = Bun.spawnSync(['git', '-C', clonePath!, 'show', `${notes.tag}:${file}`])
    if (result.exitCode !== 0) {
        throw new Error(`Cannot read ${file} at tag ${notes.tag}: ${result.stderr.toString().trim()}`)
    }
    return result.stdout.toString()
}

const methods = (await Promise.all(sourceFiles.map(async file => parseSdkSource(await sourceAtTag(file), file)))).flat()

const unknownNotes = Object.keys(notes.methods).filter(name => !methods.some(method => method.name === name))
if (unknownNotes.length > 0) {
    console.warn(`Notes for methods not found in the source: ${unknownNotes.join(', ')}`)
}

for (const [language, path] of Object.entries(outputs) as [keyof typeof outputs, string][]) {
    await writeFile(path, renderSdkReference(methods, notes, language))
    console.log(`Wrote ${path}`)
}
const undocumented = methods.filter(method => method.kind === 'none').length
console.log(`${methods.length} methods, ${undocumented} without JSDoc`)
