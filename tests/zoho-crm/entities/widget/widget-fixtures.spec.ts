import { describe, expect, test } from 'bun:test'
import { join } from 'node:path'

import { resolveWidgetDirPath, widgetResultsDirName } from '@zoho-studio/zoho-crm/widget'
import { resolveWidgetResultsDirPath } from '@zoho-studio/zoho-crm/widget-testing'

describe('resolveWidgetResultsDirPath', () => {
    test('writes results into the folder the CLI resolves for the widget', () => {
        expect(resolveWidgetResultsDirPath('/project', 'card', 'card-opens')).toBe(
            join(resolveWidgetDirPath('/project', 'card'), widgetResultsDirName, 'card-opens')
        )
        expect(resolveWidgetResultsDirPath('/project', 'card', 'card-opens')).toBe(
            '/project/widgets/zoho-crm/card/results/card-opens'
        )
    })
})
