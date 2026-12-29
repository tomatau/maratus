import type { PackageManagerScenario } from './package-manager'
import { appendFile, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { record } from './state'
import { waitToBeStopped } from './wait'

/** Marks each file it is given. Arguments that start with `-` are not files. */
export async function runFormatter(
  state: string,
  name: string,
  args: string[],
) {
  await record(state, 'formatter', {
    name,
    args,
    cwd: process.cwd(),
    from: resolve(process.env.MARATUS_FAKE_FROM ?? ''),
  })

  const { formatterFails, formatterWaits }: PackageManagerScenario = JSON.parse(
    await readFile(join(state, 'scenario.json'), 'utf8'),
  )
  if (formatterFails) {
    console.log('the fake formatter looked at your files')
    console.error('and could not format them')
    process.exit(2)
  }

  for (const file of args.filter((arg) => /\.(css|tsx?)$/.test(arg))) {
    await appendFile(file, '/* formatted */\n')
  }
  if (formatterWaits) {
    await waitToBeStopped(state)
  }
}
