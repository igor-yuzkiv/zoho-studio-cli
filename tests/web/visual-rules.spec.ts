import { describe, expect, test } from 'bun:test'
import { join } from 'node:path'

const webSourcePath = join(import.meta.dir, '../../apps/web/src')
const paletteColor =
    /\b(?:bg|text|border|ring|fill|stroke|outline|divide)-(?:red|green|blue|yellow|amber|orange|sky|violet|purple|gray|zinc|slate|neutral|stone|emerald|lime|rose|pink|indigo|cyan|teal|white|black)\b/
const hexColor = /#[0-9a-fA-F]{3,8}\b/
const iconGlyph = /[↓↑▾▸▶▼▲✓✗✕×⧉●⋯⌄›⇅]/

async function readComponents(): Promise<[string, string][]> {
    const files: [string, string][] = []

    for await (const path of new Bun.Glob('**/*.{vue,ts}').scan({ cwd: webSourcePath })) {
        files.push([path, await Bun.file(join(webSourcePath, path)).text()])
    }

    return files
}

/** design/README.md, "Visual rules": colours come from theme tokens and icons from lucide. */
describe('web app visual rules', () => {
    test('components use theme tokens, not palette or hex colours', async () => {
        const offenders = (await readComponents()).filter(([, text]) => paletteColor.test(text) || hexColor.test(text))

        expect(offenders.map(([path]) => path)).toEqual([])
    })

    test('components draw icons with lucide, not text glyphs', async () => {
        const offenders = (await readComponents()).filter(([, text]) => iconGlyph.test(text))

        expect(offenders.map(([path]) => path)).toEqual([])
    })
})
