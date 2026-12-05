import { Command } from 'commander'

import { findApiOperations, formatApiOperationCard } from '@zoho-studio/docs'

export const showApiCommand = new Command('docs:api:show')
    .description('Show one operation of a Zoho API: scopes, parameters, body, answers and error codes')
    .argument('<operationId>', 'the operation id, as docs:api:search prints it')
    .option('-s, --service <name>', 'the service, when several have an operation with this id')
    .option('--json', 'print the operation as JSON', false)
    .action(async (operationId: string, options: { service?: string; json: boolean }) => {
        const cards = await findApiOperations(operationId, { service: options.service })

        if (!cards.length) {
            throw new Error(`No operation "${operationId}"${options.service ? ` in ${options.service}` : ''}; find its id with docs:api:search.`)
        }

        const services = [...new Set(cards.map((card) => card.service))]
        if (services.length > 1) {
            throw new Error(`"${operationId}" is in several services: ${services.join(', ')}. Pass --service.`)
        }

        if (options.json) {
            console.log(JSON.stringify(cards.length === 1 ? cards[0] : cards, null, 4))
            return
        }

        console.log(cards.map(formatApiOperationCard).join('\n\n'))
    })
