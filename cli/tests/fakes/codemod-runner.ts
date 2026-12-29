import type { PackageManagerScenario } from './package-manager'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { record } from './state'

export type CodemodFailure = 'failure' | 'malformed' | 'extra-file'

export async function runCodemodRunner(state: string, args: string[]) {
  const [requestPath = ''] = args
  const request = JSON.parse(await readFile(requestPath, 'utf8'))
  await record(state, 'codemod-runner', { request, cwd: process.cwd() })

  const { codemodFailure, codemodExchange }: PackageManagerScenario =
    JSON.parse(await readFile(join(state, 'scenario.json'), 'utf8'))
  if (codemodFailure === 'failure') {
    console.error('the fake codemod refused its input')
    process.exit(1)
  }
  if (codemodFailure === 'malformed') {
    process.stdout.write('not JSON')
    return
  }

  const reply = isDeepStrictEqual(request, codemodExchange?.request)
    ? codemodExchange!.reply
    : {
        files:
          codemodFailure === 'extra-file'
            ? [...request.files, { path: '../../extra.ts', sourceText: '' }]
            : request.files,
      }
  process.stdout.write(JSON.stringify(reply))
}
