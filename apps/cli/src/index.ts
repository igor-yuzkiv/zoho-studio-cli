import { runProgram } from '@/program'

try {
    await runProgram()
} catch (error) {
    console.error(error instanceof Error ? error.message : error)
    process.exit(1)
}
