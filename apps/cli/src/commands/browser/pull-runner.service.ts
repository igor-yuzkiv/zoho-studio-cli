import { AuthError } from '@zoho-studio/auth'
import {
    createCommandLogger,
    createRunContext,
    finishPullRun,
    runInContext,
    trackPullChanges,
    type PullProgress,
    type RunContext,
} from '@zoho-studio/core'

import type { ArtifactGroup } from './artifact-groups.service'
import type { PullOptionName, PullRun } from './browser.types'

const keptRunsCount = 20

export class PullBusyError extends Error {
    constructor(readonly runningRun: PullRun) {
        super(`${runningRun.command} is still running.`)
    }
}

type RunListener = (run: PullRun) => void

/**
 * Pulls write into the same directories and share one token store, so the runner lets only one run
 * at a time, the same guarantee a person typing commands one after another has.
 */
export class PullRunner {
    private readonly runs: PullRun[] = []
    private readonly listeners = new Set<RunListener>()

    constructor(private readonly projectPath: string) {}

    get currentRun(): PullRun | undefined {
        return this.runs.find((run) => run.status === 'running')
    }

    get recentRuns(): PullRun[] {
        return [...this.runs].reverse()
    }

    subscribe(listener: RunListener): () => void {
        this.listeners.add(listener)

        return () => this.listeners.delete(listener)
    }

    /** The groups are pulled one after another as one run; one that fails does not stop the rest. */
    start(groups: ArtifactGroup[], options: Partial<Record<PullOptionName, string>>): PullRun {
        const runningRun = this.currentRun

        if (runningRun) {
            throw new PullBusyError(runningRun)
        }

        const context = createRunContext('browser', describeRun(groups, options))
        const run: PullRun = {
            id: context.id,
            area: groups[0]!.area,
            groups: groups.map((group) => group.id),
            command: context.command,
            status: 'running',
            pendingGroups: groups.map((group) => group.label),
            total: 0,
            completed: 0,
            currentItem: null,
            log: [],
            startedAt: context.startedAt.toISOString(),
            finishedAt: null,
            authRequired: false,
        }

        this.runs.push(run)
        this.runs.splice(0, Math.max(0, this.runs.length - keptRunsCount))
        this.publish(run)

        void runInContext(context, () => this.execute(run, context, groups, options))

        return run
    }

    private async execute(
        run: PullRun,
        context: RunContext,
        groups: ArtifactGroup[],
        options: Partial<Record<PullOptionName, string>>
    ) {
        const outcomes: PullRun['status'][] = []

        for (const group of groups) {
            run.pendingGroups.shift()
            run.total = 0
            run.completed = 0

            if (groups.length > 1) {
                run.log.push(describeCommand(group, options))
            }

            this.publish(run)
            outcomes.push(await this.pullGroup(run, context, group, options))
        }

        // Saved before the page hears that the run is over, because it reads the record right then.
        await finishPullRun(context)

        run.status = outcomes.every((status) => status === 'failed')
            ? 'failed'
            : outcomes.every((status) => status === 'done')
              ? 'done'
              : 'partial'
        run.finishedAt = new Date().toISOString()
        this.publish(run)
    }

    private async pullGroup(
        run: PullRun,
        context: RunContext,
        group: ArtifactGroup,
        options: Partial<Record<PullOptionName, string>>
    ): Promise<'done' | 'partial' | 'failed'> {
        const progress: PullProgress = {
            start: (total) => {
                run.total = total
                run.completed = 0
                this.publish(run)
            },
            update: (itemName) => {
                run.currentItem = itemName
                this.publish(run)
            },
            increment: () => {
                run.completed++
                this.publish(run)
            },
            stop: () => {
                run.currentItem = null
                this.publish(run)
            },
        }

        const { result, error } = await trackPullChanges({ projectPath: this.projectPath, run: context, group }, () =>
            group.pull(options, progress)
        )

        if (result) {
            run.log.push(...result.summary)

            return result.failures.length > 0 ? 'partial' : 'done'
        }

        const logger = await createCommandLogger(group.command).catch(() => null)
        logger?.error({ err: error }, 'Pull from the page failed')
        run.log.push(error instanceof Error ? error.message : String(error))
        run.authRequired ||= isAuthFailure(error)

        return 'failed'
    }

    private publish(run: PullRun) {
        for (const listener of this.listeners) {
            listener(run)
        }
    }
}

function describeCommand(group: ArtifactGroup, options: Partial<Record<PullOptionName, string>>): string {
    const names: PullOptionName[] = [...group.options, 'id']
    const flags = names.filter((name) => options[name]).map((name) => `--${name}=${options[name]}`)

    return [group.command, ...flags].join(' ')
}

/** Several groups are no single command, so the run is named after them. */
function describeRun(groups: ArtifactGroup[], options: Partial<Record<PullOptionName, string>>): string {
    if (groups.length === 1) {
        return describeCommand(groups[0]!, options)
    }

    const names = groups.length <= 3 ? groups.map((group) => group.label.toLowerCase()).join(', ') : `${groups.length} groups`

    return [`Pull ${names}`, ...(options.module ? [`of ${options.module}`] : [])].join(' ')
}

/**
 * A missing refresh token surfaces as a plain error that tells the user to run `zoho-studio login`.
 * A pull wraps what it could not fetch, so the causes are checked as well.
 */
function isAuthFailure(error: unknown): boolean {
    if (!(error instanceof Error)) {
        return false
    }

    return error instanceof AuthError || error.message.includes('zoho-studio login') || isAuthFailure(error.cause)
}
