import { readFile } from 'node:fs/promises'
import { record } from './state'

type CodemodRequest = {
  codemodPackageName: string
  codemodExportName: string
  files: Array<{ path: string; sourceText: string }>
  options: unknown
}

export async function runCodemodRunner(state: string, args: string[]) {
  const [requestPath = ''] = args
  const request: CodemodRequest = JSON.parse(
    await readFile(requestPath, 'utf8'),
  )
  await record(state, 'codemod-runner', { request, cwd: process.cwd() })

  process.stdout.write(JSON.stringify(reply(request)))
}

function reply({ files }: CodemodRequest) {
  return { files }
}
