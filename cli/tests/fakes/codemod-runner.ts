import type { PackageManagerScenario } from './package-manager'
import { readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { record } from './state'

export type CodemodFailure =
  | 'failure'
  | 'failure-on-stdout'
  | 'malformed'
  | 'extra-file'
  | 'no-files'

export async function runCodemodRunner(state: string, args: string[]) {
  const [requestPath = ''] = args
  const request = JSON.parse(await readFile(requestPath, 'utf8'))
  await record(state, 'codemod-runner', { request, cwd: process.cwd() })

  const scenario: PackageManagerScenario = JSON.parse(
    await readFile(join(state, 'scenario.json'), 'utf8'),
  )
  const { failingCodemod, codemodExchange, editDuringCodemod } = scenario
  if (editDuringCodemod) {
    const { path, contents } = editDuringCodemod
    if (contents === undefined) {
      await rm(path)
    } else {
      await writeFile(path, contents)
    }
  }
  const codemodFailure =
    !failingCodemod || failingCodemod === request.codemodPackageName
      ? scenario.codemodFailure
      : undefined
  if (codemodFailure === 'failure') {
    console.error('the fake codemod refused its input')
    process.exit(1)
  }
  if (codemodFailure === 'failure-on-stdout') {
    console.log('the fake codemod explained on stdout')
    process.exit(1)
  }
  if (codemodFailure === 'malformed') {
    process.stdout.write('not JSON')
    return
  }

  const reply = isDeepStrictEqual(request, codemodExchange?.request)
    ? codemodExchange!.reply
    : { files: replied(request.files, codemodFailure) }
  process.stdout.write(JSON.stringify(reply))
}

function replied(files: object[], failure?: CodemodFailure) {
  if (failure === 'no-files') {
    return []
  }
  return failure === 'extra-file'
    ? [...files, { path: '../../extra.ts', sourceText: '' }]
    : files
}
