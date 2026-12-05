import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { apiDocsServices, buildApiDocs } from '@zoho-studio/docs'

/**
 * A references folder with the three shapes Zoho writes specs in: the CRM's YAML with error codes in
 * example values, WorkDrive's JSON with codes as example names, and Desk's JSON whose errors live in
 * a shared Common.json.
 */
export const apiSpecFixtureFiles: Record<string, string> = {
    'crm-oas/v8.0/fields/fields.yaml': `openapi: 3.1.0
paths:
  /settings/fields:
    post:
      operationId: createFields
      summary: Create custom fields in a module
      security:
        - OAuth2: [ZohoCRM.settings.fields.CREATE]
      parameters:
        - name: module
          in: query
          required: true
          description: The API name of the module.
      requestBody:
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/FieldsBody'
      responses:
        '400':
          description: Invalid data.
          content:
            application/json:
              examples:
                notSupported:
                  value:
                    fields:
                      - code: NOT_SUPPORTED
                        status: error
components:
  schemas:
    FieldsBody:
      type: object
      required: [fields]
      properties:
        fields:
          type: array
          items:
            $ref: '#/components/schemas/Field'
    Field:
      type: object
      properties:
        data_type:
          type: string
          enum: [text, date]
        parent:
          $ref: '#/components/schemas/Field'
`,
    'crm-oas/v8.0/fields/operations/createFields/operation.md': '# POST /settings/fields\n',
    'crm-oas/v8.0/fields/operations/createFields/examples/a.json': '{"not": "a spec"}',
    'zohoworkdrive-oas/v1.0/files.json': JSON.stringify({
        openapi: '3.0.1',
        paths: {
            '/api/v1/files': {
                post: {
                    operationId: 'Create_Folder',
                    summary: 'Create Folder',
                    security: [{ 'iam-oauth2-schema': ['WorkDrive.files.CREATE'] }],
                    responses: {
                        '200': { description: 'Successfully created folder' },
                        '409': {
                            description: 'Conflict',
                            content: { 'application/json': { examples: { R801: { summary: 'Resource with same name exists' } } } },
                        },
                    },
                },
            },
        },
    }),
    'books-oas/invoices.yml': `openapi: 3.0.0
paths:
  /invoices:
    post:
      operationId: create_invoice
      summary: Create an invoice
`,
    'inventory-oas/invoices.yml': `openapi: 3.0.0
paths:
  /invoices:
    post:
      operationId: create_invoice
      summary: Create an invoice
`,
    'zohodesk-oas/v1.0/Ticket.json': JSON.stringify({
        openapi: '3.1.0',
        paths: {
            '/api/v1/tickets': {
                post: {
                    operationId: 'createTicket',
                    summary: 'Create Ticket',
                    security: [{ 'iam-oauth2-schema': ['Desk.tickets.CREATE'] }],
                    requestBody: { content: { 'application/json': { schema: { $ref: './Common.json#/components/schemas/Looped' } } } },
                    responses: { '422': { $ref: './Common.json#/components/responses/invalidData' } },
                },
            },
        },
    }),
    'zohodesk-oas/v1.0/Common.json': JSON.stringify({
        components: {
            responses: {
                invalidData: {
                    description: 'Invalid data',
                    content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
                },
            },
            schemas: {
                Error: { type: 'object', properties: { errorCode: { type: 'string', enum: ['INVALID_DATA', 'SCOPE_MISMATCH'] } } },
                Looped: { allOf: [{ $ref: '#/components/schemas/Looped' }], properties: { id: { type: 'string' } } },
            },
        },
    }),
}

/** Writes the fixture specs into a references folder and, when asked, builds their agent docs as setup does. */
export async function writeApiDocsFixtures(docsPath: string, options: { build?: boolean } = {}): Promise<void> {
    for (const [file, content] of Object.entries(apiSpecFixtureFiles)) {
        await mkdir(dirname(join(docsPath, file)), { recursive: true })
        await writeFile(join(docsPath, file), content)
    }
    if (options.build) for (const service of apiDocsServices) await buildApiDocs(service, docsPath)
}

/** A home folder whose references hold the fixture specs; the agent docs are not built yet. */
export async function createApiSpecsHome(): Promise<{ home: string; docsPath: string }> {
    const home = await mkdtemp(join(tmpdir(), 'api-docs-home-'))
    const docsPath = join(home, 'references')
    await writeApiDocsFixtures(docsPath)
    return { home, docsPath }
}

/** The same home with the agent docs of every fixture service built, as setup leaves it. */
export async function createBuiltApiDocsHome(): Promise<{ home: string; docsPath: string }> {
    const created = await createApiSpecsHome()
    await writeApiDocsFixtures(created.docsPath, { build: true })
    return created
}

export async function removeApiSpecsHome(home: string): Promise<void> {
    await rm(home, { recursive: true, force: true })
}
