/**
 * Installs the OpenAPI specs of Zoho services that `zoho-studio docs:api:*` searches, or brings them
 * up to date: git repositories are cloned and pulled, zip archives downloaded and unpacked again
 * when they change. Safe to run again.
 */
import { parseArgs } from 'node:util'

import { apiSpecServices, findApiSpecService, installApiSpec, resolveApiSpecsPath } from '@zoho-studio/zoho-api'

const { values: options } = parseArgs({
    args: Bun.argv.slice(2),
    options: {
        service: { type: 'string' },
        help: { type: 'boolean', short: 'h', default: false },
    },
})

if (options.help) {
    console.log(
        [
            'Usage: bun run api-specs [--service <name>]',
            '',
            `Installs or updates the Zoho API specs in ${resolveApiSpecsPath()}.`,
            `  --service <name>  only this service: ${apiSpecServices.map((service) => service.name).join(', ')}`,
        ].join('\n')
    )
    process.exit(0)
}

const services = options.service ? [findApiSpecService(options.service)] : apiSpecServices

if (services.some((service) => !service)) {
    console.error(`Unknown service "${options.service}". Known: ${apiSpecServices.map((service) => service.name).join(', ')}.`)
    process.exit(1)
}

console.log(`Zoho API specs in ${resolveApiSpecsPath()}`)
let failed = false

for (const service of services) {
    const result = await installApiSpec(service!)
    failed ||= result.status === 'failed'
    console.log(`  ${service!.name}: ${result.status}${result.detail ? ` — ${result.detail}` : ''}`)
}

process.exit(failed ? 1 : 0)
