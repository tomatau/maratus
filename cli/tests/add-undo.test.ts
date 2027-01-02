// surface: maratus-add
import type { PackageManagerScenario } from './fakes/package-manager'
import { expect, test } from 'bun:test'
import { chmod, readlink, stat, symlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { createProject } from './harness/project'
import { registryOf } from './harness/registry'

const config = {
  srcDir: 'src',
  componentsDir: 'components',
  packageManager: 'npm',
  formatCommand: 'path-format',
}
const menu = 'src/components/menu/Menu.tsx'
const manifest = '{"name":"app"}\n'

/**
 * `menu`, which needs a lib, npm packages, a codemod, and a theme. An
 * `itemImport` of the lib needs the other codemod too.
 */
function release(number: 1 | 2, itemImport = '') {
  const version = `${number}.0.0`
  const extra: Record<string, string> =
    number === 2 ? { 'css-files/Zeta.tsx': "import 'tiny'\n" } : {}
  return {
    clsx: { version: '2.1.1' },
    tiny: { version: '1.0.0' },
    ...registryOf({
      components: {
        menu: {
          version,
          dependencies: { '@maratus-lib/props': version },
          peerDependencies: { clsx: '^2.1.1', tiny: '^1.0.0' },
          files: {
            'meta.json': JSON.stringify({ themeTokens: [`--ara-${number}`] }),
            // The same at both releases, so a person's edit to it can stay.
            'css-files/Menu.tsx': "import 'clsx'\nimport './Item'\n",
            'css-files/Item.tsx': `${itemImport}// ${number}\n`,
            ...extra,
          },
        },
      },
      libs: {
        props: {
          version,
          files: { 'src/props.ts': `export const props = ${number}\n` },
        },
      },
    }),
  }
}
const [first, second] = [release(1), release(2)]

function newProject(files: Record<string, string> = {}) {
  return createProject({
    files: {
      'maratus.json': JSON.stringify(config),
      'package.json': manifest,
      ...files,
    },
    packageManager: { registry: first },
  })
}

/** A project that already has `menu`, with `Menu.tsx` since edited. */
async function edited() {
  const project = await newProject()
  expect(await project.run('add', 'menu')).toMatchObject({ exitCode: 0 })
  await writeFile(join(project.root, menu), 'mine\n')
  await writeFile(join(project.root, 'package.json'), manifest)
  return project
}

const projects = [
  { name: 'a new project', create: () => newProject(), flags: [] },
  { name: 'edited files', create: edited, flags: [] },
  { name: '--overwrite', create: edited, flags: ['--overwrite'] },
]

const failures: Array<{
  at: string
  scenario: Partial<PackageManagerScenario>
}> = [
  { at: 'the manifest fetch', scenario: { failsOn: '@maratus/manifest' } },
  {
    at: 'the package fetch',
    scenario: { failsOn: '@maratus-registry/menu' },
  },
  {
    at: 'the relative imports codemod',
    scenario: {
      codemodFailure: 'failure',
      failingCodemod: '@maratus-codemod/rewrite-relative-imports',
    },
  },
  {
    at: 'the internal imports codemod',
    scenario: {
      registry: release(2, "import '@maratus-lib/props'\n"),
      codemodFailure: 'failure',
      failingCodemod: '@maratus-codemod/rewrite-internal-imports',
    },
  },
  {
    at: 'the project install, after it edits files',
    scenario: { failsOn: 'tiny', lockfile: 'package-lock.json' },
  },
]

const cases = failures.flatMap((failure) =>
  projects.map((project) => ({ ...failure, ...project })),
)

test.concurrent.each(cases)(
  'PRD-009 PRD-010 PRD-013 PRD-034 leaves $name as it was after a failure at $at',
  async ({ create, flags, scenario }) => {
    await using project = await create()
    await project.setPackageManager({ registry: second, ...scenario })
    const before = await project.snapshot()

    const result = await project.run('add', 'menu', ...flags)

    expect(result.exitCode).toBe(1)
    expect(result.stderr).toStartWith('error: ')
    expect(result.stdout).not.toContain('Installed')
    expect(await project.snapshot()).toEqual(before)
  },
)

// The files are written in the order of their paths, then the theme, and the
// record last.
const unwritable = ['src/styles/maratus-theme.css', 'maratus-components.json']

test.concurrent.each(unwritable)(
  'PRD-010 undoes everything when %s cannot be written',
  async (path) => {
    await using project = await edited()
    await chmod(join(project.root, path), 0o444)
    await project.setPackageManager({
      registry: second,
      lockfile: 'package-lock.json',
    })
    const before = await project.snapshot()

    const result = await project.run('add', 'menu')

    expect(result.exitCode).toBe(1)
    expect(result.stderr).toContain('cannot write')
    expect(result.stderr).toContain(path.split('/').at(-1)!)
    expect(await project.snapshot()).toEqual(before)
  },
)

const theirs = 'theirs\n'

// `Zeta.tsx` is new, and is written after two other files.
const changing = [
  'src/components/menu/Item.tsx',
  'src/components/menu/Zeta.tsx',
  'src/styles/maratus-theme.css',
  'maratus-components.json',
].flatMap((path) =>
  [undefined, 'tiny'].map((failsOn) => ({
    path,
    failsOn,
    install: failsOn ? 'a failing install' : 'the install',
  })),
)

test.concurrent.each(changing)(
  'PRD-010 PRD-011 keeps what a person writes to $path during $install',
  async ({ path, failsOn }) => {
    await using project = await edited()
    const files = { [join(project.root, path)]: theirs }
    await project.setPackageManager({
      registry: second,
      failsOn,
      writes: { asked: 'tiny', files },
    })
    const before = await project.snapshot()

    const result = await project.run('add', 'menu', '--overwrite')

    expect(result.exitCode).toBe(1)
    expect(result.stderr).toContain(
      failsOn ? 'fails on tiny' : 'changed while add ran',
    )
    expect(await project.snapshot()).toEqual({ ...before, [path]: theirs })
  },
)

const dependencyEdit = '{"name":"edited"}\n'
const dependencyEdits = [
  {
    path: 'package.json',
    edit: 'changes',
    before: manifest,
    after: dependencyEdit,
  },
  { path: 'package.json', edit: 'disappears', before: manifest },
  { path: 'package.json', edit: 'appears', after: dependencyEdit },
  { path: 'deno.json', edit: 'appears', after: dependencyEdit },
  { path: 'deno.jsonc', edit: 'changes', before: '{}', after: dependencyEdit },
  { path: 'deno.jsonc', edit: 'disappears', before: '{}' },
]

test.concurrent.each(dependencyEdits)(
  'PRD-010 leaves only the edit when $path $edit during a codemod',
  async ({ path, before, after }) => {
    const files: Record<string, string> = {
      'maratus.json': JSON.stringify(config),
    }
    if (path.startsWith('deno.')) {
      files['maratus.json'] = JSON.stringify({
        ...config,
        packageManager: 'deno',
      })
      files['deno.jsonc'] = '{}'
    }
    if (before !== undefined) {
      files[path] = before
    }
    await using project = await createProject({ files })
    await project.setPackageManager({
      registry: first,
      editDuringCodemod: { path: join(project.root, path), contents: after },
    })

    const result = await project.run('add', 'menu')

    expect(result.exitCode).toBe(1)
    expect(result.stderr).toContain(`${path} changed while add ran`)
    expect(
      (await project.records('package-manager')).map(({ cwd }) => cwd),
    ).not.toContain(project.root)
    if (after === undefined) {
      delete files[path]
    } else {
      files[path] = after
    }
    expect(await project.snapshot()).toEqual(files)
  },
)

test.concurrent('PRD-011 PRD-012 reads the project after the picker', async () => {
  await using project = await edited()
  await project.setPackageManager({ registry: second })
  const terminal = project.runInTerminal('add')
  await terminal.shows('Select components to add')
  const theme = 'src/styles/maratus-theme.css'
  const record = await project.readJson('maratus-components.json')
  record.components.theirs = record.components.menu
  const dependencies = { clsx: '2.1.1', tiny: '1.0.0' }
  const mine = {
    [theme]: '@layer theme {\n  :root {\n    --mine: red;\n  }\n}\n',
    'package.json': JSON.stringify({ dependencies }),
    'maratus-components.json': JSON.stringify(record),
  }
  for (const [path, content] of Object.entries(mine)) {
    await writeFile(join(project.root, path), content)
  }
  const installs = async () =>
    (await project.records('package-manager')).filter(
      ({ cwd }) => cwd === project.root,
    )
  const installed = (await installs()).length

  terminal.type(' \r')

  expect(await terminal.exited).toBe(0)
  const written = await project.snapshot()
  expect(written[theme]).toContain('--mine')
  expect(written[theme]).toContain('--ara-2')
  expect(written['maratus-components.json']).toContain('"theirs"')
  expect(await installs()).toHaveLength(installed)
})

test.concurrent("PRD-010 restores a lockfile in a parent folder's workspace", async () => {
  await using project = await newProject({ '../yarn.lock': 'root\n' })
  await project.setPackageManager({
    registry: second,
    failsOn: 'tiny',
    lockfile: '../yarn.lock',
  })

  expect(await project.run('add', 'menu')).toMatchObject({ exitCode: 1 })

  const lockfile = Bun.file(join(project.root, '..', 'yarn.lock'))
  expect(await lockfile.text()).toBe('root\n')
})

// Windows has no such permissions to restore.
test.skipIf(process.platform === 'win32')(
  'PRD-010 restores the permissions of a file that an install replaced',
  async () => {
    await using project = await newProject()
    const path = join(project.root, 'package.json')
    await chmod(path, 0o600)
    await project.setPackageManager({ registry: second, failsOn: 'tiny' })

    expect(await project.run('add', 'menu')).toMatchObject({ exitCode: 1 })

    expect((await stat(path)).mode & 0o777).toBe(0o600)
  },
)

test.concurrent('PRD-010 restores and removes files that an install leaves read-only', async () => {
  await using project = await newProject()
  await chmod(join(project.root, 'package.json'), 0o444)
  await project.setPackageManager({
    registry: second,
    failsOn: 'tiny',
    lockfile: 'package-lock.json',
    readOnly: ['package.json', 'package-lock.json'],
  })
  const before = await project.snapshot()

  const result = await project.run('add', 'menu')

  expect(result.exitCode).toBe(1)
  expect(result.stderr).not.toContain('could not restore')
  expect(await project.snapshot()).toEqual(before)
})

/** A project whose `links` point beside it, where `files` may be. */
async function linked(
  links: Record<string, string>,
  files: Record<string, string> = {},
) {
  const project = await createProject({
    files: {
      'maratus.json': JSON.stringify(config),
      ...Object.fromEntries(
        Object.entries(files).map(([name, text]) => [`../${name}`, text]),
      ),
    },
    packageManager: { registry: first },
  })
  for (const [path, name] of Object.entries(links)) {
    await symlink(`../${name}`, join(project.root, path))
  }
  return project
}

const behind = (project: { root: string }, name: string) =>
  Bun.file(join(project.root, '..', name))

// Windows asks for a privilege to link a file.
const linking = test.skipIf(process.platform === 'win32')

const links = {
  // The install replaces this one with a file.
  'package.json': 'shared.json',
  // It writes through this one.
  'package-lock.json': 'lock.json',
  // It writes through this one, to make its target.
  'deno.lock': 'absent.lock',
  // It leaves this one alone.
  'pnpm-workspace.yaml': 'absent.yaml',
  // It leaves this one alone too, and the link it leads to.
  '.pnp.cjs': 'link.cjs',
}

linking.concurrent.each(['package-lock.json', 'deno.lock'])(
  'PRD-010 keeps each link, and restores what is behind %s',
  async (lockfile) => {
    await using project = await linked(links, {
      'shared.json': manifest,
      'lock.json': 'mine\n',
    })
    const next = join(project.root, '..', links['.pnp.cjs'])
    await symlink('absent.cjs', next)
    await project.setPackageManager({
      registry: second,
      failsOn: 'tiny',
      lockfile,
    })

    expect(await project.run('add', 'menu')).toMatchObject({ exitCode: 1 })

    for (const [path, name] of Object.entries(links)) {
      expect(await readlink(join(project.root, path))).toBe(`../${name}`)
    }
    expect(await readlink(next)).toBe('absent.cjs')
    expect(await behind(project, 'shared.json').text()).toBe(manifest)
    expect(await behind(project, 'lock.json').text()).toBe('mine\n')
    expect(await behind(project, 'absent.lock').exists()).toBe(false)
    expect(await behind(project, 'absent.yaml').exists()).toBe(false)
  },
)

test.concurrent('PRD-010 names each file it cannot restore, and restores the rest', async () => {
  await using project = await newProject()
  await project.setPackageManager({
    registry: second,
    failsOn: 'tiny',
    lockfile: 'package-lock.json',
    putsFolder: { asked: 'tiny', at: 'package.json', holding: 'kept' },
  })

  const result = await project.run('add', 'menu')

  expect(result.exitCode).toBe(1)
  expect(result.stderr).toContain('fails on tiny')
  expect(result.stderr).toMatch(/could not restore:\n {2}package\.json: /)
  expect(Object.keys(await project.snapshot())).toEqual([
    'maratus.json',
    'package.json',
    'package.json/kept',
  ])
})

test.concurrent('PRD-013 leaves no Maratus package in the manifest or lockfile', async () => {
  await using project = await newProject()
  await project.setPackageManager({
    registry: second,
    lockfile: 'package-lock.json',
  })

  expect(await project.run('add', 'menu')).toMatchObject({ exitCode: 0 })

  const written = await project.snapshot()
  expect(written['package.json']).toContain('clsx')
  expect(
    written['package.json']! + written['package-lock.json']!,
  ).not.toContain('@maratus')
})
