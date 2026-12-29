import { appendFile, readFile } from 'node:fs/promises'
import { join } from 'node:path'

export type FakeName =
  | 'package-manager'
  | 'codemod-runner'
  | 'formatter'
  | 'waiting'

export async function record(state: string, fake: FakeName, entry: object) {
  await appendFile(join(state, `${fake}.jsonl`), `${JSON.stringify(entry)}\n`)
}

export async function readRecords(state: string, fake: FakeName) {
  const lines = await readFile(join(state, `${fake}.jsonl`), 'utf8').catch(
    (error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') {
        return ''
      }
      throw error
    },
  )

  return lines
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line))
}
