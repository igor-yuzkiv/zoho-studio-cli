import { afterEach, describe, expect, test } from 'bun:test'
import { rm } from 'node:fs/promises'
import { join } from 'node:path'

import axios from 'axios'

import { createCommandLogger, listDailyLogFiles, logger, resolveDailyLogFilePath } from '@zoho-studio/core'

import { buildSettings, createTempProject, removeTempProject } from '../../support/temp-project'

let projectPath: string | null = null

afterEach(async () => {
    if (projectPath) {
        await removeTempProject(projectPath)
        projectPath = null
    }
})

async function startProject(logFile?: string): Promise<string> {
    projectPath = await createTempProject(logFile ? buildSettings({ logs: { file: logFile } }) : buildSettings())

    return projectPath
}

async function readEntryWithMessage(logFilePath: string, message: string): Promise<Record<string, unknown>> {
    const contents = await Bun.file(logFilePath).text()
    const entry = contents
        .split('\n')
        .filter((line) => line.length > 0)
        .map((line) => JSON.parse(line) as Record<string, unknown>)
        .find((candidate) => candidate.msg === message)

    expect(entry).toBeDefined()

    return entry as Record<string, unknown>
}

describe('shared logger', () => {
    test('writes structured JSON to logs/zoho-studio-cli-<day>.log by default', async () => {
        const path = await startProject()
        const logFilePath = resolveDailyLogFilePath(join(path, 'logs', 'zoho-studio-cli.log'))

        const commandLogger = await createCommandLogger('functions:pull')
        commandLogger.info('structured entry')

        expect(await Bun.file(logFilePath).exists()).toBe(true)
        expect(await readEntryWithMessage(logFilePath, 'structured entry')).toMatchObject({ level: 30 })
    })

    test('follows the configured log file and creates its folder', async () => {
        const path = await startProject('var/log/zoho.log')
        const logFilePath = resolveDailyLogFilePath(join(path, 'var', 'log', 'zoho.log'))

        const commandLogger = await createCommandLogger('functions:pull')
        commandLogger.info('configured entry')

        expect(await readEntryWithMessage(logFilePath, 'configured entry')).toMatchObject({ level: 30 })
    })

    test('supports the standard levels', async () => {
        const path = await startProject()
        const logFilePath = resolveDailyLogFilePath(join(path, 'logs', 'zoho-studio-cli.log'))

        const commandLogger = await createCommandLogger('functions:pull')
        commandLogger.debug('debug entry')
        commandLogger.warn('warn entry')
        commandLogger.error('error entry')

        expect(await readEntryWithMessage(logFilePath, 'debug entry')).toMatchObject({ level: 20 })
        expect(await readEntryWithMessage(logFilePath, 'warn entry')).toMatchObject({ level: 40 })
        expect(await readEntryWithMessage(logFilePath, 'error entry')).toMatchObject({ level: 50 })
    })

    test('tags every entry with the command name', async () => {
        const path = await startProject()
        const logFilePath = resolveDailyLogFilePath(join(path, 'logs', 'zoho-studio-cli.log'))

        const commandLogger = await createCommandLogger('functions:pull')
        commandLogger.info('command entry')

        expect(await readEntryWithMessage(logFilePath, 'command entry')).toMatchObject({
            command: 'functions:pull',
        })
    })

    test('serializes an error logged as { err } with its stack', async () => {
        const path = await startProject()
        const logFilePath = resolveDailyLogFilePath(join(path, 'logs', 'zoho-studio-cli.log'))

        const commandLogger = await createCommandLogger('functions:pull')
        commandLogger.error({ err: new Error('request failed') }, 'error with cause')

        const { err } = await readEntryWithMessage(logFilePath, 'error with cause')

        expect(err).toMatchObject({ type: 'Error', message: 'request failed' })
        expect((err as { stack: string }).stack).toContain('request failed')
    })

    test('does not fail the command when the log cannot be written', async () => {
        const path = await startProject()
        const commandLogger = await createCommandLogger('functions:pull')
        await rm(join(path, 'logs'), { recursive: true, force: true })
        await Bun.write(join(path, 'logs'), 'a file where the folder should be')

        expect(() => commandLogger.info('lost entry')).not.toThrow()
    })

    test('shares one instance between the command loggers', async () => {
        await startProject()

        expect((await createCommandLogger('a')).level).toBe(logger.level)
        expect(logger.level).toBe('debug')
    })
})

describe('daily log files', () => {
    const daysAgo = (count: number) => {
        const date = new Date()

        return new Date(date.getFullYear(), date.getMonth(), date.getDate() - count)
    }

    test('put the local day before the extension', () => {
        expect(resolveDailyLogFilePath('/p/logs/cli.log', new Date(2026, 0, 5, 23, 59))).toBe('/p/logs/cli-2026-01-05.log')
        expect(resolveDailyLogFilePath('/p/logs/cli', new Date(2026, 11, 26))).toBe('/p/logs/cli-2026-12-26')
    })

    test('older than 14 days are deleted, everything else in the folder stays', async () => {
        const path = await startProject()
        const logFilePath = join(path, 'logs', 'zoho-studio-cli.log')
        const others = [logFilePath, join(path, 'logs', 'zoho-studio-cli-notes.log'), join(path, 'logs', 'other-2020-01-01.log')]
        const kept = resolveDailyLogFilePath(logFilePath, daysAgo(14))
        const old = resolveDailyLogFilePath(logFilePath, daysAgo(15))
        for (const filePath of [...others, kept, old]) await Bun.write(filePath, '')

        const commandLogger = await createCommandLogger('functions:pull')
        commandLogger.info('first line of the day')

        expect(await Bun.file(old).exists()).toBe(false)
        for (const filePath of [...others, kept]) expect(await Bun.file(filePath).exists()).toBe(true)
        expect(listDailyLogFiles(logFilePath).map((file) => file.path)).toEqual([
            resolveDailyLogFilePath(logFilePath),
            kept,
        ])
    })
})

describe('an HTTP error in the log', () => {
    const token = '1000.0123456789abcdef0123456789abcdef.fedcba9876543210fedcba9876543210'
    const secrets = [token, 'session-cookie', 'body-value', 'query-value', 'inline-value', 'answer-value']

    async function logFailedRequest(key: string, baseUrl: string): Promise<string> {
        const path = await startProject()
        const commandLogger = await createCommandLogger('functions:pull')
        const error = await axios
            .post(
                `${baseUrl}/crm/v8/settings/functions?inline=inline-value`,
                { name: 'body-value' },
                {
                    params: { search: 'query-value' },
                    headers: { Authorization: `Zoho-oauthtoken ${token}`, Cookie: 'sid=session-cookie' },
                }
            )
            .catch((failure: unknown) => failure)

        commandLogger.error({ [key]: error }, 'request failed')
        commandLogger.error({ [key]: new Error('Wrapped', { cause: error }) }, 'wrapped failure')

        return Bun.file(resolveDailyLogFilePath(join(path, 'logs', 'zoho-studio-cli.log'))).text()
    }

    function startRefusingServer() {
        return Bun.serve({
            port: 0,
            fetch: () =>
                Response.json(
                    { code: 'NOT_SUPPORTED', message: 'module is not supported', details: { value: 'answer-value' } },
                    { status: 400, headers: { 'Set-Cookie': 'sid=session-cookie' } }
                ),
        })
    }

    for (const key of ['err', 'error']) {
        test(`keeps no token, cookie, body or query value under \`${key}\``, async () => {
            const server = startRefusingServer()

            try {
                const contents = await logFailedRequest(key, server.url.origin)

                expect(contents).toContain('request failed')
                for (const secret of secrets) expect(contents).not.toContain(secret)
            } finally {
                await server.stop(true)
            }
        })
    }

    test('keeps what explains the failure', async () => {
        const server = startRefusingServer()

        try {
            const contents = await logFailedRequest('err', server.url.origin)
            const [plain, wrapped] = contents
                .trim()
                .split('\n')
                .map((line) => JSON.parse(line).err)
            const facts = {
                request: { method: 'POST', url: `${server.url.origin}/crm/v8/settings/functions?inline=…&search=…` },
                status: 400,
                zoho: { code: 'NOT_SUPPORTED', message: 'module is not supported' },
            }

            expect(plain).toMatchObject(facts)
            expect(plain.stack).toContain('AxiosError')
            expect(wrapped).toMatchObject({ message: 'Wrapped', cause: facts })
        } finally {
            await server.stop(true)
        }
    })

    test('keeps no secret when the server is unreachable', async () => {
        const server = startRefusingServer()
        const { origin } = server.url
        await server.stop(true)

        const contents = await logFailedRequest('err', origin)

        expect(contents).toContain('/crm/v8/settings/functions')
        for (const secret of secrets) expect(contents).not.toContain(secret)
    })

    test('keeps no query value of an address that is not a valid URL', async () => {
        const path = await startProject()
        const commandLogger = await createCommandLogger('static-resources:pull')
        const messages = [
            '"/relative/a.js?signature=query-value&name=two query-value" cannot be parsed as a URL.',
            'Invalid URL: relative/a.js?signature=query-value',
        ]
        for (const message of messages) commandLogger.error({ err: new TypeError(message) }, 'failed')

        const contents = await Bun.file(resolveDailyLogFilePath(join(path, 'logs', 'zoho-studio-cli.log'))).text()

        expect(contents).toContain('relative/a.js?')
        expect(contents).not.toContain('query-value')
    })

    test('masks secret fields whatever their value is, and the line stays valid JSON', async () => {
        const path = await startProject()
        const commandLogger = await createCommandLogger('functions:pull')
        const headers = { 'set-cookie': ['a=secret-1; Path=/', 'b=secret-2'], cookie: 'a=secret-3; b=secret-4' }

        commandLogger.info({ headers, password: null, client_secret: 987654 }, 'fields')
        commandLogger.info(`cookie: a=secret-5; b=secret-6`)
        commandLogger.info(JSON.stringify(headers))

        const contents = await Bun.file(resolveDailyLogFilePath(join(path, 'logs', 'zoho-studio-cli.log'))).text()
        const [fields] = contents.trim().split('\n').map((line) => JSON.parse(line))

        expect(fields).toMatchObject({
            headers: { 'set-cookie': '[redacted]', cookie: '[redacted]' },
            client_secret: '[redacted]',
            msg: 'fields',
        })
        expect(contents).not.toMatch(/secret-\d|987654/)
    })

    test('masks a token written into a message', async () => {
        const path = await startProject()
        const commandLogger = await createCommandLogger('functions:pull')
        commandLogger.info({ answer: JSON.stringify({ access_token: 'plain-secret' }) }, `sent Zoho-oauthtoken ${token}`)

        const contents = await Bun.file(resolveDailyLogFilePath(join(path, 'logs', 'zoho-studio-cli.log'))).text()

        expect(contents).not.toContain(token)
        expect(contents).not.toContain('plain-secret')
        expect(() => JSON.parse(contents)).not.toThrow()
    })
})
