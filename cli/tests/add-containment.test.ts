// surface: maratus-add
import type { PackageManagerScenario } from './fakes/package-manager'
import { expect, test } from 'bun:test'
import { mkdir, symlink } from 'node:fs/promises'
import { join } from 'node:path'
import { createProject } from './harness/project'
import { registryOf } from './harness/registry'

const config = {
  srcDir: 'src',
  componentsDir: 'components',
  packageManager: 'npm',
}

type Menu = {
  source?: string
  dependencies?: Record<string, string>
  peerDependencies?: Record<string, string>
}

function menu({ source = '', ...declared }: Menu = {}) {
  return registryOf({
    components: {
      menu: {
        version: '1.0.0',
        ...declared,
        files: { 'css-files/Menu.tsx': source },
      },
    },
    libs: {},
  })
}

/** A project beside a folder that nothing may be written to. */
function newProject(packageManager: PackageManagerScenario, options = {}) {
  return createProject({
    files: {
      'maratus.json': JSON.stringify({ ...config, ...options }),
      '../outside/keep': 'untouched\n',
    },
    packageManager,
  })
}

type Project = Awaited<ReturnType<typeof newProject>>

/** Every file in the project and beside it, apart from the harness's own. */
async function everything(project: Project) {
  const tree = await project.readTree('..')
  return Object.fromEntries(
    Object.entries(tree).filter(
      ([path]) =>
        !/^\.\.\/(bin|state|tmp)\//.test(path) &&
        !path.includes('node_modules/'),
    ),
  )
}

/** A registry whose manifest has `entry` under `name` in one of its groups. */
function listing(
  group: 'components' | 'codemods',
  name: string,
  entry: object,
) {
  const registry = menu()
  const manifest = JSON.parse(
    registry['@maratus/manifest']!.files!['dist/index.json']!,
  )
  manifest[group][name] = { version: '1.0.0', ...entry }
  registry['@maratus/manifest']!.files!['dist/index.json'] =
    JSON.stringify(manifest)
  return registry
}

/**
 * A `menu` whose own `package.json` declares `name`, which the registry does not
 * install.
 */
function declaring(name: string) {
  const packageJson = { version: '1.0.0', dependencies: { [name]: '1.0.0' } }
  return registryOf({
    components: {
      menu: {
        version: '1.0.0',
        files: {
          'package.json': JSON.stringify(packageJson),
          'css-files/Menu.tsx': '',
        },
      },
    },
    libs: {},
  })
}

const flag = '--prefix=..'

/** A `menu` that imports the npm package `name`, declared with `range`. */
function needing(name: string, range: string) {
  const source = `import '${name}'\n`
  return menu({ source, peerDependencies: { [name]: range } })
}

const unsafeSpecs = [
  ['clsx', 'file:../outside'],
  ['clsx', 'https://example.invalid/clsx.tgz'],
  ['clsx', 'owner/repository'],
  ['clsx', '%PATH%'],
  ['clsx', '1" && echo'],
  ['clsx', '1\n2'],
  ['clsx pwn', '1.0.0'],
] as const

const hostile: Array<{
  sends: string
  add?: string
  scenario: PackageManagerScenario
  said: string
  /** How many installs run before the refusal. */
  installs?: number
}> = [
  {
    sends: 'a manifest name with ..',
    add: '../../../evil',
    scenario: {
      registry: listing('components', '../../../evil', {
        package: '@maratus-registry/../../../evil',
      }),
    },
    said: "invalid package '@maratus-registry/../../../evil' in @maratus/manifest",
    // The manifest's alone.
    installs: 1,
  },
  ...['@maratus-codemod/..', '@maratus-registry/menu'].map((name) => ({
    sends: `the codemod package ${name}`,
    scenario: {
      registry: listing('codemods', 'rewrite-relative-imports', {
        package: name,
        exportName: 'rewriteRelativeImports',
      }),
    },
    said: `invalid codemod package '${name}' in @maratus/manifest`,
    installs: 1,
  })),
  ...['@maratus-lib/..', '@maratus-registry/../../evil'].map((name) => ({
    sends: `the dependency ${name}`,
    scenario: { registry: declaring(name) },
    said: `invalid dependency '${name}' in @maratus-registry/menu`,
  })),
  {
    sends: 'a codemod reply with another path',
    scenario: {
      registry: menu({ source: "import './Menu'\n" }),
      codemodFailure: 'extra-file',
    },
    said: 'rewrite-relative-imports',
  },
  ...unsafeSpecs.map(([name, range]) => ({
    sends: `the npm package ${JSON.stringify(`${name}@${range}`)}`,
    scenario: { registry: needing(name, range) },
    said: 'cannot install',
  })),
  {
    sends: 'a file named as a flag',
    scenario: {
      registry: registryOf({
        components: {
          menu: {
            version: '1.0.0',
            files: { 'css-files/--config=evil.tsx': '' },
          },
        },
        libs: {},
      }),
    },
    said: 'invalid file path --config=evil.tsx in @maratus-registry/menu',
  },
  {
    // The install would read it as a flag that moves where it writes.
    sends: 'an npm package named as a flag',
    scenario: { registry: needing(flag, '1.0.0') },
    said: flag,
  },
]

test.concurrent.each(hostile)(
  'NFR-003 writes nothing when a package sends $sends',
  async ({ add = 'menu', scenario, said, installs }) => {
    await using project = await newProject(scenario)
    const before = await everything(project)

    const result = await project.run('add', add)

    expect(result.exitCode).toBe(1)
    expect(result.stderr).toContain(said)
    if (installs) {
      expect(await project.records('package-manager')).toHaveLength(installs)
    }
    expect(await everything(project)).toEqual(before)
  },
)

const links = ['src/components/menu', 'src/lib/props']

test.concurrent.each(links)(
  'NFR-003 does not write through %s when it is a symlink out of the project',
  async (link) => {
    const registry = registryOf({
      components: {
        menu: {
          version: '1.0.0',
          dependencies: { '@maratus-lib/props': '1.0.0' },
          files: { 'css-files/Menu.tsx': '' },
        },
      },
      libs: { props: { version: '1.0.0', files: { 'src/props.ts': '' } } },
    })
    await using project = await newProject({ registry })
    await mkdir(join(project.root, link, '..'), { recursive: true })
    // A junction needs no privilege on Windows.
    const outside = join(project.root, '..', 'outside')
    await symlink(outside, join(project.root, link), 'junction')
    const before = await everything(project)

    const result = await project.run('add', 'menu', '--overwrite')

    expect(result.exitCode).toBe(1)
    expect(result.stderr).toContain('cannot copy through')
    expect(result.stderr).toContain('it is not a plain folder')
    expect(await everything(project)).toEqual(before)
  },
)

test.concurrent('NFR-003 does not copy from a source folder that is a symlink', async () => {
  await using project = await newProject({ registry: {} })
  const outside = join(project.root, '..', 'outside')
  await project.setPackageManager({
    registry: registryOf({
      components: {
        menu: { version: '1.0.0', links: { 'css-files': outside } },
      },
      libs: {},
    }),
  })
  const before = await everything(project)

  const result = await project.run('add', 'menu')

  expect(result.exitCode).toBe(1)
  expect(result.stderr).toContain('cannot copy through')
  expect(result.stderr).toContain('it is not a plain folder')
  expect(await everything(project)).toEqual(before)
})

test.concurrent('NFR-003 writes to a componentsDir that the person puts outside the project', async () => {
  await using project = await newProject(
    { registry: menu() },
    { componentsDir: join('..', '..', 'shared') },
  )

  expect(await project.run('add', 'menu')).toMatchObject({ exitCode: 0 })

  expect(Object.keys(await everything(project))).toContain(
    '../shared/menu/Menu.tsx',
  )
})
