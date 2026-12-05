import { describe, expect, test } from 'bun:test'
import { readdir, readFile } from 'node:fs/promises'
import { dirname, join, relative } from 'node:path'

const repositoryRoot = join(import.meta.dir, '../..')
const pluginPath = join(repositoryRoot, 'plugins/claude/zoho-studio')
const mirrorPath = join(repositoryRoot, 'plugins-ua/claude/zoho-studio')
const sharedReferencesDirName = 'references'

async function listFiles(directory: string): Promise<string[]> {
    const entries = await readdir(directory, { withFileTypes: true, recursive: true }).catch(() => [])

    return entries
        .filter((entry) => entry.isFile())
        .map((entry) => relative(directory, join(entry.parentPath, entry.name)))
        .sort()
}

async function listSkillNames(): Promise<string[]> {
    const entries = await readdir(join(pluginPath, 'skills'), { withFileTypes: true })

    return entries
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .sort()
}

async function readSkill(skillName: string): Promise<string> {
    return readFile(join(pluginPath, 'skills', skillName, 'SKILL.md'), 'utf8')
}

/** Everything in a folder of `references/` is knowledge about Zoho; the files at its root are about the plugin itself. */
async function listZohoKnowledgeFiles(rootPath = pluginPath): Promise<string[]> {
    const files = await listFiles(join(rootPath, sharedReferencesDirName))

    return files.filter((file) => file.includes('/'))
}

function readDescription(skill: string): string {
    return /^description: (.*)$/m.exec(skill)?.[1] ?? ''
}

describe('the zoho-studio plugin', () => {
    test('has the shared skills without a prefix and the skills of a service under its prefix', async () => {
        expect(await listSkillNames()).toEqual([
            'basics',
            'crm-pull',
            'crm-widget-add',
            'crm-widget-develop',
            'crm-widget-testing',
            'findings',
            'scripts',
            'setup',
            'sources',
        ])
    })

    test('names every skill after its folder', async () => {
        const misnamed: string[] = []

        for (const skillName of await listSkillNames()) {
            if (!new RegExp(`^name: ${skillName}$`, 'm').test(await readSkill(skillName))) {
                misnamed.push(skillName)
            }
        }

        expect(misnamed).toEqual([])
    })

    test('keeps a reference two skills read at the plugin level, never in a neighbouring skill', async () => {
        const reachingIntoAnotherSkill: string[] = []

        for (const file of await listFiles(join(pluginPath, 'skills'))) {
            const text = await readFile(join(pluginPath, 'skills', file), 'utf8')

            if (/\.\.\/[a-z-]+\//.test(text) || /skills\/[a-z-]+\/references\//.test(text)) {
                reachingIntoAnotherSkill.push(file)
            }
        }

        expect(reachingIntoAnotherSkill).toEqual([])
    })

    test('points only at references that exist', async () => {
        const broken: string[] = []
        const files = [
            ...(await listFiles(join(pluginPath, 'skills'))).map((file) => join('skills', file)),
            ...(await listFiles(join(pluginPath, sharedReferencesDirName))).map((file) => join(sharedReferencesDirName, file)),
        ]

        for (const file of files) {
            const text = await readFile(join(pluginPath, file), 'utf8')

            for (const [, target] of text.matchAll(/\$\{CLAUDE_PLUGIN_ROOT\}\/([\w./-]+\.md)/g)) {
                if (!(await Bun.file(join(pluginPath, target!)).exists())) {
                    broken.push(`${file} -> ${target}`)
                }
            }
        }

        expect(broken).toEqual([])
    })

    test('links one reference to another only where the file exists', async () => {
        const broken: string[] = []

        for (const file of await listZohoKnowledgeFiles()) {
            const filePath = join(pluginPath, sharedReferencesDirName, file)
            const text = await readFile(filePath, 'utf8')

            for (const [, target] of text.matchAll(/\]\((?!https?:)([^)#]+\.md)\)/g)) {
                if (!(await Bun.file(join(dirname(filePath), target!)).exists())) {
                    broken.push(`${file} -> ${target}`)
                }
            }
        }

        expect(broken).toEqual([])
    })

    test('lists every reference about Zoho in the sources skill', async () => {
        const sources = await readSkill('sources')
        const unlisted = (await listZohoKnowledgeFiles()).filter(
            (file) => !sources.includes(`\${CLAUDE_PLUGIN_ROOT}/${sharedReferencesDirName}/${file}`)
        )

        expect(await listZohoKnowledgeFiles()).not.toEqual([])
        expect(unlisted).toEqual([])
    })

    test('keeps the references about Zoho free of the studio', async () => {
        const mentioningTheStudio: string[] = []

        for (const file of await listZohoKnowledgeFiles()) {
            const text = await readFile(join(pluginPath, sharedReferencesDirName, file), 'utf8')

            if (/zoho-studio|z-crm:|docs:api|emulator|the skill|widgets\/</i.test(text)) {
                mentioningTheStudio.push(file)
            }
        }

        for (const file of await listZohoKnowledgeFiles(mirrorPath)) {
            const text = await readFile(join(mirrorPath, sharedReferencesDirName, file), 'utf8')

            if (/zoho-studio|z-crm:|docs:api|емулятор|скіл|widgets\/</i.test(text)) {
                mentioningTheStudio.push(`ua: ${file}`)
            }
        }

        expect(mentioningTheStudio).toEqual([])
    })

    test('names the studio, its instructions and the API docs in the skills an agent starts from', async () => {
        const basics = readDescription(await readSkill('basics'))
        const sources = readDescription(await readSkill('sources'))

        expect(basics).toContain('zoho-studio instructions')
        expect(sources).toContain('zoho-studio instructions')
        expect(sources).toContain('zoho-studio docs:api')
    })

    test('has a Ukrainian mirror of every skill and reference at the same path', async () => {
        for (const directory of ['skills', sharedReferencesDirName]) {
            expect(await listFiles(join(mirrorPath, directory))).toEqual(await listFiles(join(pluginPath, directory)))
        }
    })
})
