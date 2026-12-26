import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test'

import { reportPullResult } from '@zoho-studio/core'

describe('reportPullResult', () => {
    beforeEach(() => {
        process.exitCode = 0
    })

    afterEach(() => {
        process.exitCode = 0
    })

    test('prints the summary and leaves the exit code alone when nothing failed', () => {
        const log = spyOn(console, 'log').mockImplementation(() => {})

        reportPullResult({ summary: ['Functions found: 2'], failures: [], removedPaths: [] })

        expect(log).toHaveBeenCalledWith('Functions found: 2')
        expect(process.exitCode).toBe(0)
        log.mockRestore()
    })

    test('sets a non-zero exit code when some items failed', () => {
        const log = spyOn(console, 'log').mockImplementation(() => {})

        reportPullResult({ summary: ['Failed: 1'], failures: [{ name: 'first', message: 'boom' }], removedPaths: [] })

        expect(process.exitCode).toBe(1)
        log.mockRestore()
    })
})
