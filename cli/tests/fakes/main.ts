import { runCodemodRunner } from './codemod-runner'
import { runFormatter } from './formatter'
import { runPackageManager } from './package-manager'

const [name = '', ...args] = process.argv.slice(2)
const state = process.env.MARATUS_FAKE_STATE

if (!state) {
  throw new Error('expected MARATUS_FAKE_STATE')
}

if (name === 'maratus-codemod-runner') {
  await runCodemodRunner(state, args)
} else if (name.endsWith('-format')) {
  await runFormatter(state, name, args)
} else {
  await runPackageManager(state, name, args)
}
