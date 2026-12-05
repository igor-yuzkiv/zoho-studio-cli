import { Command } from 'commander'

import { formatApiOperationLine, searchApiOperations } from '@zoho-studio/zoho-api'

export const searchApiCommand = new Command('docs:api:search')
    .description('Find operations of Zoho APIs in the installed OpenAPI specs')
    .argument('<words...>', 'words every found operation holds: in its id, path, scopes or summary')
    .option('-s, --service <name>', 'look only in this service: crm, desk, workdrive, books, inventory')
    .option('--json', 'print the operations as JSON', false)
    .action(async (words: string[], options: { service?: string; json: boolean }) => {
        const operations = await searchApiOperations(words, { service: options.service })

        if (options.json) {
            console.log(JSON.stringify(operations, null, 4))
            return
        }

        if (!operations.length) {
            console.log(`No operation holds every word of "${words.join(' ')}".`)
            return
        }

        for (const operation of operations) console.log(formatApiOperationLine(operation))
    })
