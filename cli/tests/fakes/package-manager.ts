import type { CodemodFailure } from './codemod-runner'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { installShim } from './shim'
import { record } from './state'

export type FakePackage = {
  version: string
  dependencies?: Record<string, string>
  /** Declared, and not installed. */
  peerDependencies?: Record<string, string>
  /** Programs the package links into `node_modules/.bin`. */
  bin?: string[]
  /** Contents by path inside the package. */
  files?: Record<string, string>
}

export type PackageManagerScenario = {
  registry: Record<string, FakePackage>
  /** Adds the named packages to the folder's `package.json`. */
  savesDependencies?: boolean
  /** Writes a lockfile of this name. */
  lockfile?: string
  /** Fails, after its other effects, when asked for this package. */
  failsOn?: string
  codemodFailure?: CodemodFailure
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
    if (!found || (version !== 'latest' && version !== found.version)) {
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

  if (scenario.savesDependencies) {
    await saveDependencies(
      cwd,
      requested.map(({ packageName }) => [
        packageName,
        scenario.registry[packageName]!.version,
      ]),
    )
  }

  if (scenario.lockfile) {
    await writeFile(
      join(cwd, scenario.lockfile),
      `${[...installed].join('\n')}\n`,
    )
  }

  if (scenario.failsOn && installed.has(scenario.failsOn)) {
    console.error(`the fake ${name} fails on ${scenario.failsOn}`)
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
  const { version, dependencies, peerDependencies, bin, files = {} } = found
  const all = {
    'package.json': JSON.stringify({
      name: packageName,
      version,
      dependencies,
      peerDependencies,
    }),
    ...files,
  }

  for (const [path, content] of Object.entries(all)) {
    await mkdir(dirname(join(root, path)), { recursive: true })
    await writeFile(join(root, path), content)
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
  await writeFile(path, `${JSON.stringify(manifest, null, 2)}\n`)
}
