import { join } from 'node:path'

import { resolveCredentialsHome } from '@zoho-studio/core'

export const docsDirName = 'references'

/** Built from the sources by setup, read by the commands: the sources stay as Zoho publishes them. */
export const docsDataDirName = '.docs'

/** `~/.zoho-studio/references`, or under `ZOHO_STUDIO_HOME` when it is set. */
export function resolveDocsPath(): string {
    return join(resolveCredentialsHome(), docsDirName)
}
