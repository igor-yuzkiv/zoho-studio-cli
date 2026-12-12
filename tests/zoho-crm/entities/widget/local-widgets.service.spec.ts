import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { listLocalWidgets, readLocalWidget, resolveWidgetDirPath } from '@zoho-studio/zoho-crm/widget'

import { createTempProject, removeTempProject } from '../../../support/temp-project'

let projectPath: string

async function write(relativePath: string, content: unknown) {
    const filePath = join(projectPath, relativePath)
    await mkdir(join(filePath, '..'), { recursive: true })
    await writeFile(filePath, JSON.stringify(content))
}

const description = { url: 'http://127.0.0.1:5000/app/widget.html' }

beforeEach(async () => {
    projectPath = await createTempProject()
})

afterEach(async () => {
    await removeTempProject(projectPath)
})

describe('resolveWidgetDirPath', () => {
    test('puts a widget under the folder of its Zoho service', () => {
        expect(resolveWidgetDirPath('/project', 'card')).toBe('/project/src/zoho-crm/widgets/card')
    })
})

describe('listLocalWidgets', () => {
    test('lists the widgets of src/zoho-crm/widgets/ by name', async () => {
        await write('src/zoho-crm/widgets/b/widget.json', description)
        await write('src/zoho-crm/widgets/a/widget.json', description)

        expect((await listLocalWidgets(projectPath)).map((widget) => widget.name)).toEqual(['a', 'b'])
    })

    test('skips a folder without widget.json', async () => {
        await write('src/zoho-crm/widgets/card/widget.json', description)
        await mkdir(join(projectPath, 'src/zoho-crm/widgets/empty'), { recursive: true })

        expect((await listLocalWidgets(projectPath)).map((widget) => widget.name)).toEqual(['card'])
    })

    test('finds none when the project has no src/zoho-crm/widgets/', async () => {
        expect(await listLocalWidgets(projectPath)).toEqual([])
    })

    test('does not read a widget that sits directly in widgets/', async () => {
        await write('widgets/card/widget.json', description)

        expect(await listLocalWidgets(projectPath)).toEqual([])
    })
})

describe('readLocalWidget', () => {
    test('names the file it expected when the widget does not exist', async () => {
        await expect(readLocalWidget(projectPath, 'nope')).rejects.toThrow(
            'Widget "nope" has no src/zoho-crm/widgets/nope/widget.json.'
        )
    })
})
