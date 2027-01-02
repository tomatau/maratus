import type { PackageManagerScenario } from '../fakes/package-manager'
import type { FakeName } from '../fakes/state'
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  realpath,
  rm,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { delimiter, dirname, join, relative, resolve, sep } from 'node:path'
import { installShim, shimEnv } from '../fakes/shim'
import { readRecords } from '../fakes/state'
import { spawnInTerminal } from './terminal'
import { installWrapper } from './wrapper'

// The package managers, and a formatter.
const onPath = ['bun', 'deno', 'npm', 'pnpm', 'yarn', 'path-format']

const LOCAL_BUILD = 'target/release/maratus'

export function binaryUnderTest() {
  return resolve(process.env.MARATUS_BIN ?? LOCAL_BUILD)
}

/**
 * A temporary project that runs the binary under test, with fake package
 * managers and a fake formatter on `PATH`. Dispose of it with `await using`.
 */
export async function createProject({
  files = {},
  packageManager = { registry: {} },
  env: overrides = {},
  throughWrapper = false,
}: {
  /** Contents by path inside the project. A path ending in `/` is a folder. */
  files?: Record<string, string>
  packageManager?: PackageManagerScenario
  /** Environment variables to set for the binary, or to unset. */
  env?: Record<string, string | undefined>
  /** Runs the binary as the npm package does, through its wrapper. */
  throughWrapper?: boolean
} = {}) {
  // Resolved, so it compares with the folder a child process reports.
  const sandbox = await realpath(await mkdtemp(join(tmpdir(), 'maratus-test-')))
  const root = join(sandbox, 'project')
  const bin = join(sandbox, 'bin')
  const state = join(sandbox, 'state')
  const temp = join(sandbox, 'tmp')

  for (const directory of [root, bin, state, temp]) {
    await mkdir(directory)
  }
  const command = throughWrapper
    ? await installWrapper(sandbox, binaryUnderTest())
    : [binaryUnderTest()]
  await Promise.all(onPath.map((name) => installShim(bin, name)))
  await writeFile(join(state, 'scenario.json'), JSON.stringify(packageManager))
  for (const [path, content] of Object.entries(files)) {
    if (path.endsWith('/')) {
      await mkdir(join(root, path), { recursive: true })
      continue
    }
    await mkdir(dirname(join(root, path)), { recursive: true })
    await writeFile(join(root, path), content)
  }

  const env: Record<string, string | undefined> = {
    ...process.env,
    ...shimEnv,
    MARATUS_FAKE_STATE: state,
    MARATUS_CONFIG_FILE: undefined,
    // Bun, which runs the tests, sets its own.
    npm_config_user_agent: undefined,
    NO_COLOR: undefined,
    FORCE_COLOR: undefined,
    CLICOLOR: undefined,
    CLICOLOR_FORCE: undefined,
    TMPDIR: temp,
    TMP: temp,
    TEMP: temp,
    ...overrides,
  }
  // Windows spells it `Path`, and would otherwise see both.
  const pathKey =
    Object.keys(env).find((key) => key.toUpperCase() === 'PATH') ?? 'PATH'
  env[pathKey] = `${bin}${delimiter}${env[pathKey] ?? ''}`

  const terminals: Array<ReturnType<typeof spawnInTerminal>> = []
  const children: Bun.Subprocess[] = []

  function start(...args: string[]) {
    const child = Bun.spawn([...command, ...args], {
      cwd: root,
      env,
      stdin: 'ignore',
      stdout: 'pipe',
      stderr: 'pipe',
    })
    children.push(child)
    const result = Promise.all([
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
      child.exited,
    ]).then(([stdout, stderr, exitCode]) => ({ exitCode, stdout, stderr }))
    return {
      kill: (signal: NodeJS.Signals) => child.kill(signal),
      exited: child.exited,
      result,
    }
  }

  const run = (...args: string[]) => start(...args).result

  return {
    root,

    run,

    /** Runs the binary, and hands it back while it runs, to signal it. */
    start,

    runInTerminal(...args: string[]) {
      const terminal = spawnInTerminal([...command, ...args], {
        cwd: root,
        env,
      })
      terminals.push(terminal)
      return terminal
    },

    /** Changes what the fake package managers do from the next run. */
    async setPackageManager(scenario: PackageManagerScenario) {
      await writeFile(join(state, 'scenario.json'), JSON.stringify(scenario))
    },

    async readJson(path: string) {
      return JSON.parse(await readFile(join(root, path), 'utf8'))
    },

    /** Every file under `directory`, by its `/`-separated project path. */
    async readTree(directory: string) {
      const entries = await readdir(join(root, directory), {
        recursive: true,
        withFileTypes: true,
      })
      return Object.fromEntries(
        await Promise.all(
          entries
            .filter((entry) => entry.isFile())
            .map(async (entry) => {
              const path = join(entry.parentPath, entry.name)
              return [
                relative(root, path).split(sep).join('/'),
                await readFile(path, 'utf8'),
              ]
            }),
        ),
      )
    },

    /**
     * Every file and folder of the project, apart from `node_modules`, with
     * what each file holds.
     */
    async snapshot() {
      const entries = await readdir(root, {
        recursive: true,
        withFileTypes: true,
      })
      const found = entries.map(async (entry) => {
        const path = join(entry.parentPath, entry.name)
        const name = relative(root, path).split(sep).join('/')
        const held = entry.isFile() ? await readFile(path, 'utf8') : null
        return [name, held] as const
      })
      return Object.fromEntries(
        (await Promise.all(found))
          .filter(([name]) => !name.split('/').includes('node_modules'))
          .sort(([a], [b]) => a.localeCompare(b)),
      )
    },

    /** The names of what the binary has left in the temporary folder. */
    async temporaryFiles() {
      const names = await readdir(temp)
      return names.filter((name) => name.startsWith('maratus-'))
    },

    /**
     * The next thing a waiting fake says after the first `skip`, which fails
     * if the binary ends first.
     */
    async waiting(exited: Promise<unknown>, skip = 0) {
      let ended = false
      void exited.then(() => (ended = true))
      for (;;) {
        const found = (await readRecords(state, 'waiting'))[skip]
        if (found) {
          return found
        }
        if (ended) {
          throw new Error('the binary ended before any fake waited')
        }
        await Bun.sleep(5)
      }
    },

    /** What a fake was asked, oldest first. */
    records(fake: FakeName) {
      return readRecords(state, fake)
    },

    async [Symbol.asyncDispose]() {
      await Promise.all(terminals.map((terminal) => terminal.close()))
      for (const child of children) {
        child.kill()
      }
      await rm(sandbox, { recursive: true, force: true })
    },
  }
}
