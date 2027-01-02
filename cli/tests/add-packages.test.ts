// surface: maratus-add
import type { PackageManagerScenario } from './fakes/package-manager'
import { expect, test } from 'bun:test'
import { createProject } from './harness/project'
import { registryOf } from './harness/registry'

const configFor = (packageManager: string) =>
  JSON.stringify({
    srcDir: 'src',
    componentsDir: 'components',
    packageManager,
  })

const npm = {
  clsx: { version: '2.1.1' },
  optional: { version: '1.0.0' },
  plain: { version: '3.0.0' },
  react: { version: '19.2.0' },
  unused: { version: '1.0.0' },
}

// `button` imports a package of each kind, and its lib imports `react` too.
const registry = {
  ...npm,
  ...registryOf({
    components: {
      button: {
        version: '1.0.0',
        dependencies: { '@maratus-lib/props': '1.0.0', plain: '~3.0.0' },
        peerDependencies: {
          clsx: '^2.1.1',
          react: '^19.0.0',
          unused: '^1.0.0',
        },
        optionalDependencies: { optional: '>=1 <2' },
        files: {
          'meta.json': JSON.stringify({ themeTokens: ['--ara-color'] }),
          'css-files/Button.tsx': `import { clsx } from 'clsx'
import 'optional'
import 'plain/sub'
import type { ReactNode } from 'react'
`,
        },
      },
    },
    libs: {
      props: {
        version: '1.0.0',
        peerDependencies: { react: '^19.0.0' },
        files: { 'src/props.ts': "import 'react'\n" },
      },
    },
  }),
}

const all = ['clsx@^2.1.1', 'optional@>=1 <2', 'plain@~3.0.0', 'react@^19.0.0']

async function projectWith(
  packageJson: object | undefined,
  packageManager: Partial<PackageManagerScenario> = {},
  files: Record<string, string> = {},
) {
  return createProject({
    files: {
      'maratus.json': configFor('npm'),
      ...(packageJson && { 'package.json': JSON.stringify(packageJson) }),
      ...files,
    },
    packageManager: { registry, ...packageManager },
  })
}

/** What the package manager was asked to run in the project. */
async function installs(project: Awaited<ReturnType<typeof createProject>>) {
  const records = await project.records('package-manager')
  return records
    .filter(({ cwd }) => cwd === project.root)
    .map(({ name, args }) => [name, ...args])
}

const managers = [
  { manager: 'npm', command: ['npm', 'install'], scheme: '' },
  { manager: 'bun', command: ['bun', 'add'], scheme: '' },
  { manager: 'pnpm', command: ['pnpm', 'add'], scheme: '' },
  { manager: 'yarn', command: ['yarn', 'add'], scheme: '' },
  { manager: 'deno', command: ['deno', 'add'], scheme: 'npm:' },
]

// The range reaches a `.cmd` shim on Windows, where `^`, `>` and `<` are syntax.
test.concurrent.each(managers)(
  'PRD-012 installs the imported packages at their ranges with $command',
  async ({ manager, command, scheme }) => {
    await using project = await projectWith(
      {},
      {},
      { 'maratus.json': configFor(manager) },
    )

    const result = await project.run('add', 'button')

    expect(result).toMatchObject({ exitCode: 0 })
    expect(await installs(project)).toEqual([
      [...command, ...all.map((spec) => scheme + spec)],
    ])
    expect((await project.readJson('package.json')).dependencies).toEqual({
      clsx: '^2.1.1',
      optional: '>=1 <2',
      plain: '~3.0.0',
      react: '^19.0.0',
    })
    for (const spec of all) {
      expect(result.stdout).toContain(spec)
    }
  },
)

const declared = [
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies',
]

test.concurrent.each(declared)(
  'PRD-012 leaves a package declared in %s alone',
  async (field) => {
    await using project = await projectWith({ [field]: { react: '18.0.0' } })

    expect(await project.run('add', 'button')).toMatchObject({ exitCode: 0 })

    expect(await installs(project)).toEqual([
      ['npm', 'install', ...all.filter((spec) => !spec.startsWith('react@'))],
    ])
    expect((await project.readJson('package.json'))[field].react).toBe('18.0.0')
  },
)

// Deno declares them there when the project has no `package.json`.
test.concurrent.each(['deno.json', 'deno.jsonc'])(
  'PRD-012 leaves a package that %s imports alone',
  async (file) => {
    const declared = `{
  // Both kinds of comment, and trailing commas, are allowed.
  "imports": {
    "react": "npm:react@18.0.0", /* "clsx": "" */
  },
}
`
    await using project = await projectWith(
      undefined,
      {},
      { 'maratus.json': configFor('deno'), [file]: declared },
    )

    expect(await project.run('add', 'button')).toMatchObject({ exitCode: 0 })

    expect(await installs(project)).toEqual([
      [
        'deno',
        'add',
        ...all
          .filter((spec) => !spec.startsWith('react@'))
          .map((spec) => `npm:${spec}`),
      ],
    ])
  },
)

test.concurrent('PRD-012 runs no package manager in the project when nothing is missing', async () => {
  const dependencies = { clsx: '2', optional: '1', plain: '3', react: '19' }
  await using project = await projectWith({ dependencies })

  const result = await project.run('add', 'button')

  expect(result).toMatchObject({ exitCode: 0 })
  expect(result.stdout).not.toContain('Installed packages')
  expect(await installs(project)).toEqual([])
})

const failingInstalls = [
  { on: 'stderr', failsOnStdout: false },
  { on: 'stdout', failsOnStdout: true },
]

test.concurrent.each(failingInstalls)(
  'PRD-012 writes no file when the install fails, and says why from $on',
  async ({ failsOnStdout }) => {
    await using project = await projectWith(undefined, {
      failsOn: 'clsx',
      failsOnStdout,
    })

    const result = await project.run('add', 'button')

    expect(result.exitCode).not.toBe(0)
    expect(result.stderr).toContain('clsx@^2.1.1')
    expect(result.stderr).toContain('the fake npm fails on clsx')
    const paths = Object.keys(await project.readTree('.'))
    expect(paths.filter((path) => path.startsWith('src/'))).toEqual([])
  },
)

test.concurrent("PRD-005 does not count a component's devDependencies as declared", async () => {
  await using project = await projectWith(
    {},
    {
      registry: {
        react: { version: '19.2.0' },
        ...registryOf({
          components: {
            menu: {
              version: '1.0.0',
              files: {
                'package.json': JSON.stringify({
                  version: '1.0.0',
                  devDependencies: { react: '^19.0.0' },
                }),
                'css-files/Menu.tsx': "import 'react'\n",
              },
            },
          },
        }),
      },
    },
  )

  const result = await project.run('add', 'menu')

  expect(result.exitCode).not.toBe(0)
  expect(result.stderr).toContain('react')
  expect(await installs(project)).toEqual([])
})

/** The registry with this range of `react` on the lib. */
const libWantsReact = (range: string) => ({
  ...registry,
  '@maratus-lib/props': {
    version: '1.0.0',
    peerDependencies: { react: range },
    files: { 'src/props.ts': "import 'react'\n" },
  },
})

// Today's published libs ask for more than the components do.
test.concurrent.each(['^19.0.1', '^19.1.1'])(
  'PRD-012 installs the higher of two caret ranges in one major: %s',
  async (range) => {
    await using project = await projectWith(
      {},
      { registry: libWantsReact(range) },
    )

    expect(await project.run('add', 'button')).toMatchObject({ exitCode: 0 })

    expect((await installs(project))[0]).toContain(`react@${range}`)
  },
)

test.concurrent.each(['^18.0.0', '~19.1.0'])(
  'PRD-012 stops at ranges it cannot reconcile, naming both: ^19.0.0 and %s',
  async (range) => {
    await using project = await projectWith(
      {},
      { registry: libWantsReact(range) },
    )

    const result = await project.run('add', 'button')

    expect(result.exitCode).not.toBe(0)
    for (const word of ['react', range, '^19.0.0', 'button', 'props']) {
      expect(result.stderr).toContain(word)
    }
    expect(await installs(project)).toEqual([])
    expect(Object.keys(await project.readTree('.')).sort()).toEqual([
      'maratus.json',
      'package.json',
    ])
  },
)
