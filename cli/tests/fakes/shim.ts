import { symlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const main = join(import.meta.dir, 'main.ts')

// Shebang scripts name their interpreter through PATH, where `bun` is a fake.
export const shimEnv = {
  MARATUS_FAKE_RUNTIME: process.execPath,
  MARATUS_FAKE_MAIN: main,
}

/** Puts a fake program called `name` in `directory`. */
export async function installShim(directory: string, name: string) {
  if (process.platform === 'win32') {
    await writeFile(
      join(directory, `${name}.cmd`),
      `@set "MARATUS_FAKE_FROM=%~dp0"\r\n@"%MARATUS_FAKE_RUNTIME%" "%MARATUS_FAKE_MAIN%" ${name} %*\r\n`,
    )
    return
  }

  // A link, because Linux can refuse to run a script this process just wrote.
  await symlink(join(import.meta.dir, 'shim.sh'), join(directory, name)).catch(
    (error: NodeJS.ErrnoException) => {
      if (error.code !== 'EEXIST') {
        throw error
      }
    },
  )
}
