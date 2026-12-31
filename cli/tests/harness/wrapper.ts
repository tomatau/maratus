import { chmod, copyFile, mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { readRepoContext } from '@maratus/utils'

const { repoConfig, repoRoot } = await readRepoContext(import.meta.url)
const wrapper = join(
  repoRoot,
  repoConfig.workspaces.packages.path,
  'maratus-cli/bin/maratus.mjs',
)

/** Runs the wrapper as Node would on another platform and architecture. */
export async function runWrapperOn(platform: string, arch: string) {
  const pretend = `Object.defineProperties(process, {
    platform: { value: '${platform}' },
    arch: { value: '${arch}' },
  })`
  const child = Bun.spawn(
    [
      'node',
      '--import',
      `data:text/javascript,${encodeURIComponent(pretend)}`,
      wrapper,
    ],
    { stdout: 'ignore', stderr: 'pipe' },
  )
  const [stderr, exitCode] = await Promise.all([
    new Response(child.stderr).text(),
    child.exited,
  ])
  return { exitCode, stderr }
}

/** Where an install under `directory` puts this platform's binary. */
export function platformBinary(directory: string) {
  const platform = `cli-${process.platform}-${process.arch}`
  const name = process.platform === 'win32' ? 'maratus.exe' : 'maratus'
  return join(directory, 'node_modules', '@maratus', platform, 'bin', name)
}

/**
 * Lays out the npm package and its platform package under `directory`, as an
 * install does, with `binary` as the platform's. Returns the command to run.
 */
export async function installWrapper(directory: string, binary: string) {
  const scope = join(directory, 'node_modules', '@maratus')
  const installed = platformBinary(directory)
  const platform = dirname(dirname(installed))
  const script = join(scope, 'cli', 'bin', 'maratus.mjs')

  await mkdir(join(scope, 'cli', 'bin'), { recursive: true })
  await mkdir(dirname(installed), { recursive: true })
  await copyFile(wrapper, script)
  await writeFile(join(platform, 'package.json'), '{}')
  await copyFile(binary, installed)
  await chmod(installed, 0o755)

  return ['node', script]
}
