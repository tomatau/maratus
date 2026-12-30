import { chmod, copyFile, mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const wrapper = join(
  import.meta.dir,
  '../../../packages/maratus-cli/bin/maratus.mjs',
)

/**
 * Lays out the npm package and its platform package under `directory`, as an
 * install does, with `binary` as the platform's. Returns the command to run.
 */
export async function installWrapper(directory: string, binary: string) {
  const scope = join(directory, 'node_modules', '@maratus')
  const platform = join(scope, `cli-${process.platform}-${process.arch}`)
  const name = process.platform === 'win32' ? 'maratus.exe' : 'maratus'
  const script = join(scope, 'cli', 'bin', 'maratus.mjs')

  await mkdir(join(scope, 'cli', 'bin'), { recursive: true })
  await mkdir(join(platform, 'bin'), { recursive: true })
  await copyFile(wrapper, script)
  await writeFile(join(platform, 'package.json'), '{}')
  await copyFile(binary, join(platform, 'bin', name))
  await chmod(join(platform, 'bin', name), 0o755)

  return ['node', script]
}
