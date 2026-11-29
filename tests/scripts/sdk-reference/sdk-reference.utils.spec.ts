import { describe, expect, test } from 'bun:test'

import { parseSdkSource, renderSdkReference, type SdkNotes } from '../../../scripts/sdk-reference/sdk-reference.utils'

const source = `var ZOHO = {
    CRM: {
        API: {
            /**
             * @function addNotes
             * @description Add Notes to a record
             * @param {Object} config - Configuration Object.
             * @param {String} config.Entity - SysRefName of the module.
             * @returns {Promise} Resolved with notes creation status
             * @memberof ZOHO.CRM.API
             */
            addNotes: function(data) {
                return data
            },
            addNotesAttachment: function(data) {
                return data
            },
            /*
             * @function GetCurrentEnvironment
             * @memberof ZOHO.CRM.API
             * @description get Current org info
             */
            GetCurrentEnvironment: function() {},
            /*
             * @function createUser
             * @memberof ZOHO.CRM.API
             createUser: function(data) {},
             */
        },
    },
}
/**
 * @callback zrc.get
 * @param {string} path path to make call
 * @param {ZrcRequestConfig} [requestConfig] Optional request configuration
 * @returns {Promise<ZrcResponse>}
 */
var ZDK = {
    Client: {
        /**
         * @description Send response to Client Script
         * @memberof ZDK.Client
         * @function
         * @param {String} request_uuid - unique id
         */
        sendResponse: function (request_uuid) {},
        /**
         * @function
         * @description Show a toast message
         */
        showMessage: async function (text, options) {},
    },
}
`

describe('parseSdkSource', () => {
    const methods = parseSdkSource(source, 'lib/ZohoCrmHelper.js')

    test('reads a method documented with @function and @memberof', () => {
        const addNotes = methods.find(method => method.name === 'ZOHO.CRM.API.addNotes')
        expect(addNotes).toEqual({
            name: 'ZOHO.CRM.API.addNotes',
            kind: 'published',
            description: 'Add Notes to a record',
            params: [
                { name: 'config', type: 'Object', description: 'Configuration Object.' },
                { name: 'config.Entity', type: 'String', description: 'SysRefName of the module.' },
            ],
            returns: { type: 'Promise', description: 'Resolved with notes creation status' },
            file: 'lib/ZohoCrmHelper.js',
            line: 12,
        })
    })

    test('reads a zrc method documented with @callback', () => {
        const get = methods.find(method => method.name === 'zrc.get')
        expect(get?.kind).toBe('published')
        expect(get?.params.map(param => param.name)).toEqual(['path', '[requestConfig]'])
        expect(get?.returns?.type).toBe('Promise<ZrcResponse>')
    })

    test('takes the name of an unnamed @function from the definition after it', () => {
        expect(methods.find(method => method.name === 'ZDK.Client.sendResponse')?.line).toBe(46)
    })

    test('lists a defined method without JSDoc under the namespace of the method before it', () => {
        const attachment = methods.find(method => method.name === 'ZOHO.CRM.API.addNotesAttachment')
        expect(attachment).toMatchObject({ kind: 'none', line: 15, params: [] })
    })

    test('reads a method described in a plain /* comment */', () => {
        expect(methods.find(method => method.name === 'ZOHO.CRM.API.GetCurrentEnvironment')).toMatchObject({
            kind: 'comment',
            description: 'get Current org info',
        })
    })

    test('leaves out a method that exists only inside a comment', () => {
        expect(methods.some(method => method.name.endsWith('createUser'))).toBe(false)
    })

    test('keeps the order of the source', () => {
        expect(methods.map(method => method.name)).toEqual([
            'ZOHO.CRM.API.addNotes',
            'ZOHO.CRM.API.addNotesAttachment',
            'ZOHO.CRM.API.GetCurrentEnvironment',
            'zrc.get',
            'ZDK.Client.sendResponse',
            'ZDK.Client.showMessage',
        ])
    })
})

describe('renderSdkReference', () => {
    const methods = parseSdkSource(source, 'lib/ZohoCrmHelper.js')
    const notes: SdkNotes = {
        repository: 'zoho/embeddedApp-js-sdk',
        tag: '1.5',
        docsPages: ['ZOHO_CRM_API', 'zrc'],
        methods: {
            'ZOHO.CRM.API.addNotes': {
                status: 'documented',
                docs: 'https://example.com/add-notes',
                note: { en: 'Answers in the REST shape.', ua: 'Відповідає у формі REST.' },
            },
        },
    }

    test('links each method to its line at the tag and shows its status', () => {
        const text = renderSdkReference(methods, notes, 'en')
        expect(text).toContain(
            '[source](https://github.com/zoho/embeddedApp-js-sdk/blob/1.5/lib/ZohoCrmHelper.js#L12)',
        )
        expect(text).toContain('`documented`')
        expect(text).toContain('[docs](https://example.com/add-notes)')
        expect(text).toContain('Answers in the REST shape.')
    })

    test('marks a method with a JSDoc block documented and links its page on the docs site', () => {
        const text = renderSdkReference(methods, notes, 'en')
        expect(text).toMatch(/zrc\.get\(path, \[requestConfig\]\)`\*\* — `documented`/)
        expect(text).toContain('[docs](https://www.zohocrm.dev/explore/widgets/v1.5/zrc)')
    })

    test('marks a method with a plain comment or none source-only', () => {
        const text = renderSdkReference(methods, notes, 'en')
        expect(text).toMatch(/GetCurrentEnvironment\(\)`\*\* — `source-only`/)
        expect(text).toMatch(/addNotesAttachment\(\)`\*\* — `source-only`[^\n]*\n {2}- No description in the source\./)
    })

    test('builds the docs link of a ZOHO.CRM method from its namespace and name', () => {
        const withoutNotes: SdkNotes = { ...notes, methods: {} }
        expect(renderSdkReference(methods, withoutNotes, 'en')).toContain(
            '[docs](https://www.zohocrm.dev/explore/widgets/v1.5/ZOHO_CRM_API#addNotes)',
        )
    })

    test('writes the note in the language asked for', () => {
        expect(renderSdkReference(methods, notes, 'ua')).toContain('Відповідає у формі REST.')
    })

    test('marks a JSDoc method source-only when its namespace has no page on the docs site', () => {
        expect(renderSdkReference(methods, notes, 'en')).toMatch(/ZDK\.Client\.sendResponse\(request_uuid\)`\*\* — `source-only`/)
    })

    test('groups methods by namespace', () => {
        const text = renderSdkReference(methods, notes, 'en')
        expect(text.indexOf('## `ZOHO.CRM.API`')).toBeLessThan(text.indexOf('## `zrc`'))
        expect(text).toContain('## `ZDK.Client`')
    })
})
