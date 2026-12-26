import { Command } from 'commander'

import { createCommandLogger, createRunContext, finishPullRun, runInContext } from '@zoho-studio/core'
import { allowCrmWrites } from '@zoho-studio/zoho-crm'

import { version } from '../../../package.json'

import { initCommand } from '@/commands/init'
import { loginCommand } from '@/commands/login'
import { statusCommand } from '@/commands/zoho-crm/status'
import { orgInfoCommand } from '@/commands/zoho-crm/org'
import { presetCommand } from '@/commands/preset'
import {
    deployFunctionCommand,
    importFunctionCommand,
    runFunctionCommand,
    makeFunctionCommand,
    pullFunctionsCommand,
} from '@/commands/zoho-crm/functions'
import { pullModulesCommand } from '@/commands/zoho-crm/modules'
import { pullFieldsCommand } from '@/commands/zoho-crm/fields'
import { makeMigrationCommand } from '@/commands/zoho-crm/migrations'
import { pullLayoutsCommand } from '@/commands/zoho-crm/layouts'
import { pullWorkflowsCommand } from '@/commands/zoho-crm/workflows'
import { pullWebhooksCommand } from '@/commands/zoho-crm/webhooks'
import { pullWorkflowActionsCommand } from '@/commands/zoho-crm/workflow-actions'
import { pullBlueprintsCommand } from '@/commands/zoho-crm/blueprints'
import { pullGlobalPicklistsCommand } from '@/commands/zoho-crm/global-picklists'
import { pullProfilesCommand } from '@/commands/zoho-crm/profiles'
import { pullClientScriptsCommand } from '@/commands/zoho-crm/client-scripts'
import { pullStaticResourcesCommand } from '@/commands/zoho-crm/static-resources'
import { makeWidgetCommand, pullWidgetsCommand, serveWidgetsCommand } from '@/commands/zoho-crm/widgets'
import { browserCommand } from '@/commands/browser'
import { instructionsCommand } from '@/commands/instructions'
import { searchApiCommand, showApiCommand } from '@/commands/docs/api'

export function createProgram(): Command {
    // Commands that write check what they send on their own; the read-only default guards project scripts.
    allowCrmWrites()

    const program = new Command()

    program.name('zoho-studio').version(version, '-V, --version', 'print the version of zoho-studio')

    program.addCommand(initCommand)
    program.addCommand(loginCommand)
    program.addCommand(statusCommand)
    program.addCommand(orgInfoCommand)
    program.addCommand(pullFunctionsCommand)
    program.addCommand(makeFunctionCommand)
    program.addCommand(importFunctionCommand)
    program.addCommand(deployFunctionCommand)
    program.addCommand(runFunctionCommand)
    program.addCommand(pullModulesCommand)
    program.addCommand(pullFieldsCommand)
    program.addCommand(makeMigrationCommand)
    program.addCommand(pullLayoutsCommand)
    program.addCommand(pullWorkflowsCommand)
    program.addCommand(pullWebhooksCommand)
    program.addCommand(pullWorkflowActionsCommand)
    program.addCommand(pullBlueprintsCommand)
    program.addCommand(pullGlobalPicklistsCommand)
    program.addCommand(pullProfilesCommand)
    program.addCommand(pullClientScriptsCommand)
    program.addCommand(pullStaticResourcesCommand)
    program.addCommand(makeWidgetCommand)
    program.addCommand(pullWidgetsCommand)
    program.addCommand(serveWidgetsCommand)
    program.addCommand(browserCommand)
    program.addCommand(presetCommand)
    program.addCommand(searchApiCommand)
    program.addCommand(showApiCommand)
    program.addCommand(instructionsCommand)

    return program
}

/** Runs one command line as one run: its log lines share an id, its pulls one record, and its error is logged. */
export async function runProgram(args: string[] = process.argv.slice(2)): Promise<void> {
    const program = createProgram()
    const run = createRunContext('cli', args.join(' '))

    await runInContext(run, async () => {
        try {
            await program.parseAsync(args, { from: 'user' })
            await finishPullRun(run)
        } catch (error) {
            await finishPullRun(run, error)
            await logCommandError(program, args, error)
            throw error
        }
    })
}

/** Only the command's name is logged: its arguments can be record data, as those of `z-crm:functions:run`. */
async function logCommandError(program: Command, args: string[], error: unknown): Promise<void> {
    const command = program.commands.find((candidate) => args.includes(candidate.name()))?.name() ?? program.name()
    // Outside a project there is no log to write to.
    const logger = await createCommandLogger(command).catch(() => null)

    logger?.error({ err: error }, 'Command failed')
}
