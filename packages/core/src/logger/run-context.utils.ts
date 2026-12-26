import { AsyncLocalStorage } from 'node:async_hooks'

export type RunSource = 'browser' | 'cli'

/** One thing a person started: a command, a preset with all its steps, or a pull from the page. */
export type RunContext = {
    /** On every log line of the run, and the id of its pull record. */
    id: string
    source: RunSource
    /** The command as it was run, without the binary name. */
    command: string
    startedAt: Date
}

const runStorage = new AsyncLocalStorage<RunContext>()

export function createRunContext(source: RunSource, command: string): RunContext {
    const startedAt = new Date()

    // Starts with the start time, so sorting ids by name sorts the runs by time.
    const id = `${startedAt.toISOString().replace(/[:.]/g, '-')}-${crypto.randomUUID().slice(0, 8)}`

    return { id, source, command, startedAt }
}

/** Everything `work` starts, however deep, belongs to the run. */
export function runInContext<T>(run: RunContext, work: () => T): T {
    return runStorage.run(run, work)
}

export function getCurrentRun(): RunContext | null {
    return runStorage.getStore() ?? null
}
