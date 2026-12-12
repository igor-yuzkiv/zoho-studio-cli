import { describe, expect, test } from 'bun:test'
import { join } from 'node:path'

import { widgetResultsRelativeDirPath } from '@zoho-studio/zoho-crm/widget'
import { resolveWidgetResultsDirPath } from '@zoho-studio/zoho-crm/widget-testing'

describe('resolveWidgetResultsDirPath', () => {
    test('writes results into the logs folder the CLI names for the widget', () => {
        expect(resolveWidgetResultsDirPath('/project', 'card', 'card-opens')).toBe(
            join('/project', widgetResultsRelativeDirPath('card'), 'card-opens')
        )
        expect(resolveWidgetResultsDirPath('/project', 'card', 'card-opens')).toBe(
            '/project/logs/zoho-crm/widgets/card/card-opens'
        )
    })
})
