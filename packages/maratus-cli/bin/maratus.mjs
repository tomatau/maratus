#!/usr/bin/env node

import { spawn } from 'node:child_process'
import { constants as fsConstants } from 'node:fs'
import { access } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
const require = createRequire(import.meta.url)

function platformPackageName() {
  const key = `${process.platform}-${process.arch}`

  switch (key) {
    case 'darwin-arm64':
      return '@maratus/cli-darwin-arm64'
    case 'linux-x64':
      return '@maratus/cli-linux-x64'
    case 'win32-x64':
      return '@maratus/cli-win32-x64'
    default:
      return null
  }
}

const packageName = platformPackageName()
if (!packageName) {
  console.error(
    `Maratus CLI does not support ${process.platform}-${process.arch}.`,
  )
  process.exit(1)
}

let binaryPath

try {
  const packageJsonPath = require.resolve(`${packageName}/package.json`)
  const binaryName = process.platform === 'win32' ? 'maratus.exe' : 'maratus'
  binaryPath = join(dirname(packageJsonPath), 'bin', binaryName)
} catch (error) {
  console.error(
    error.code === 'MODULE_NOT_FOUND'
      ? [
          `Maratus CLI not installed for ${process.platform}-${process.arch}.`,
          `Expected package: ${packageName}`,
        ].join('\n')
      : [
          `Maratus CLI cannot read its package for ${process.platform}-${process.arch}.`,
          `Package: ${packageName}`,
          `Cause: ${error.message}`,
        ].join('\n'),
  )
  process.exit(1)
}

try {
  const accessMode =
    process.platform === 'win32' ? fsConstants.F_OK : fsConstants.X_OK
  await access(binaryPath, accessMode)
} catch (error) {
  console.error(
    error.code === 'ENOENT'
      ? [
          'Maratus CLI binary is not packaged yet for this platform.',
          `Expected package: ${packageName}`,
          `Expected executable at: ${binaryPath}`,
        ].join('\n')
      : [
          'Maratus CLI binary cannot be run.',
          `At: ${binaryPath}`,
          `Cause: ${error.message}`,
        ].join('\n'),
  )
  process.exit(1)
}

// Windows sends these to the binary too, and `kill` there ends it at once.
const onWindows = process.platform === 'win32'
const signals = onWindows
  ? ['SIGINT', 'SIGBREAK', 'SIGHUP']
  : ['SIGINT', 'SIGTERM', 'SIGHUP']

function failed(error) {
  console.error(error.message)
  process.exit(1)
}

let child

try {
  child = spawn(binaryPath, process.argv.slice(2), { stdio: 'inherit' })
} catch (error) {
  // Node throws some failures to start, and emits the others.
  failed(error)
}

// The binary undoes its changes when interrupted, so wait for it to end.
for (const signal of signals) {
  process.on(signal, () => {
    if (!onWindows) {
      child.kill(signal)
    }
  })
}

child.on('exit', (code, signal) => {
  if (signal) {
    process.removeAllListeners(signal)
    process.kill(process.pid, signal)
    return
  }
  process.exit(code ?? 1)
})

child.on('error', failed)
