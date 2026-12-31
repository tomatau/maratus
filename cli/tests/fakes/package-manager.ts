import type { CodemodFailure } from './codemod-runner'
import {
  chmod,
  mkdir,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { installShim } from './shim'
import { record } from './state'
import { waitToBeStopped } from './wait'

export type FakePackage = {
  version: string
  dependencies?: Record<string, string>
  /** Declared, and not installed. */
  peerDependencies?: Record<string, string>
  /** Declared, and not installed. */
  optionalDependencies?: Record<string, string>
  /** Programs the package links into `node_modules/.bin`. */
  bin?: string[]
  /** Contents by path inside the package. */
  files?: Record<string, string>
  /** Folders inside the package that link elsewhere, by path. */
  links?: Record<string, string>
}

export type PackageManagerScenario = {
  registry: Record<string, FakePackage>
  /** Writes a lockfile of this name. */
  lockfile?: string
  /** Fails, after its other effects, when asked for this package. */
  failsOn?: string
  /** It says why on stdout, and leaves only blank lines on stderr. */
  failsOnStdout?: boolean
  codemodFailure?: CodemodFailure
  editDuringCodemod?: { path: string; contents?: string }
  /** The only codemod that fails, by package name. Else each one does. */
  failingCodemod?: string
  /** Puts a folder at `at`, in place of any file, when asked for `asked`. */
  putsFolder?: { asked: string; at: string; holding?: string }
  /** Files to write, as a person might, while `asked` installs. */
  writes?: { asked: string; files: Record<string, string> }
  /** Paths in the project to make read-only, when asked for `failsOn`. */
  readOnly?: string[]
  /** Waits to be stopped, after its other effects, when asked for `asked`. */
  waitsOn?: {
    asked: string
    withChild?: boolean
    childIgnoresInterrupt?: boolean
    ignoringTerm?: boolean
  }
  /** The formatter waits to be stopped, after it changes the files. */
  formatterWaits?: boolean
  /** The formatter changes nothing, and fails. */
  formatterFails?: boolean
  /** What the codemod runner replies to this exact request. */
  codemodExchange?: { request: object; reply: object }
}

export async function runPackageManager(
  state: string,
  name: string,
  args: string[],
) {
  const cwd = process.cwd()
  await record(state, 'package-manager', { name, args, cwd })

  const scenario: PackageManagerScenario = JSON.parse(
    await readFile(join(state, 'scenario.json'), 'utf8'),
  )
  // The first word is the verb, such as `add` or `install`.
  const requested = args
    .filter((arg) => !arg.startsWith('-'))
    .slice(1)
    .map((spec) => parseSpec(spec.replace(/^npm:/, '')))

  const pending = [...requested]
  const installed = new Set<string>()
  for (const { packageName, version } of pending) {
    if (installed.has(packageName)) {
      continue
    }

    const found = scenario.registry[packageName]
    const wanted =
      version === 'latest' ||
      Bun.semver.satisfies(found?.version ?? '', version)
    if (!found || !wanted) {
      throw new Error(`no ${packageName}@${version} in the fake registry`)
    }

    // pnpm and Deno link only the requested packages at the top level.
    const store = stores[name]
    const hoisted =
      store && !requested.some((r) => r.packageName === packageName)
    const modules = join(cwd, 'node_modules', hoisted ? store : '')
    await install(cwd, join(modules, packageName), packageName, found)
    installed.add(packageName)
    for (const [dependency, range] of Object.entries(
      found.dependencies ?? {},
    )) {
      pending.push({ packageName: dependency, version: range })
    }
  }

  // As real ones do, it declares what it was asked for.
  await saveDependencies(
    cwd,
    requested.map(({ packageName, version }) => [
      packageName,
      version === 'latest' ? scenario.registry[packageName]!.version : version,
    ]),
  )

  if (scenario.lockfile) {
    await writeFile(
      join(cwd, scenario.lockfile),
      `${[...installed].join('\n')}\n`,
    )
  }

  const { putsFolder } = scenario
  if (putsFolder && installed.has(putsFolder.asked)) {
    const folder = join(cwd, putsFolder.at)
    await rm(folder, { force: true })
    await mkdir(folder, { recursive: true })
    if (putsFolder.holding) {
      await writeFile(join(folder, putsFolder.holding), '')
    }
  }

  const { writes } = scenario
  if (writes && installed.has(writes.asked)) {
    for (const [path, content] of Object.entries(writes.files)) {
      await mkdir(dirname(path), { recursive: true })
      await writeFile(path, content)
    }
  }

  if (scenario.waitsOn && installed.has(scenario.waitsOn.asked)) {
    await waitToBeStopped(state, scenario.waitsOn)
  }

  if (scenario.failsOn && installed.has(scenario.failsOn)) {
    for (const path of scenario.readOnly ?? []) {
      await chmod(join(cwd, path), 0o444)
    }
    const why = `the fake ${name} fails on ${scenario.failsOn}`
    if (scenario.failsOnStdout) {
      console.log(why)
      console.error('\n')
    } else {
      console.error(why)
    }
    process.exit(1)
  }
}

const stores: Record<string, string> = {
  pnpm: '.pnpm/node_modules',
  deno: '.deno/node_modules',
}

function parseSpec(spec: string) {
  const at = spec.lastIndexOf('@')

  return at > 0
    ? { packageName: spec.slice(0, at), version: spec.slice(at + 1) }
    : { packageName: spec, version: 'latest' }
}

async function install(
  cwd: string,
  root: string,
  packageName: string,
  found: FakePackage,
) {
  const { bin, files = {}, links = {}, ...declared } = found
  const all = {
    'package.json': JSON.stringify({ name: packageName, ...declared }),
    ...files,
  }

  for (const [path, content] of Object.entries(all)) {
    await mkdir(dirname(join(root, path)), { recursive: true })
    await writeFile(join(root, path), content)
  }

  for (const [path, target] of Object.entries(links)) {
    // A junction needs no privilege on Windows.
    await symlink(target, join(root, path), 'junction')
  }

  for (const program of bin ?? []) {
    const binDirectory = join(cwd, 'node_modules', '.bin')
    await mkdir(binDirectory, { recursive: true })
    await installShim(binDirectory, program)
  }
}

async function saveDependencies(cwd: string, entries: string[][]) {
  const path = join(cwd, 'package.json')
  const manifest = JSON.parse(await readFile(path, 'utf8').catch(() => '{}'))
  manifest.dependencies = {
    ...manifest.dependencies,
    ...Object.fromEntries(entries),
  }
  // As real ones do, it replaces the file, which resets its permissions.
  await rm(path, { force: true })
  await writeFile(path, `${JSON.stringify(manifest, null, 2)}\n`)
}
