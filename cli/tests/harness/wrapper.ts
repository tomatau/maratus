import { chmod, copyFile, mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const wrapper = join(
  import.meta.dir,
  '../../../packages/maratus-cli/bin/maratus.mjs',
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
