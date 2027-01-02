// surface: maratus-add
import type { FakePackage } from './fakes/package-manager'
import { expect, test } from 'bun:test'
import { mkdir, rm, symlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { createProject } from './harness/project'
import { registryOf } from './harness/registry'

const config = {
  srcDir: 'src',
  componentsDir: 'components',
  packageManager: 'npm',
  formatCommand: 'path-format',
}
const marked = '/* formatted */\n'

const menu = 'src/components/menu/Menu.tsx'
const item = 'src/components/menu/Item.tsx'
const lib = 'src/lib/props/props.ts'

/** `menu`, which needs a lib and `clsx`, with every file at one release. */
function release(number: 1 | 2): Record<string, FakePackage> {
  const version = `${number}.0.0`
  const source = (name: string) => `export const ${name} = ${number}\n`
  return {
    clsx: { version: '2.1.1' },
    ...registryOf({
      components: {
        menu: {
          version,
          dependencies: { '@maratus-lib/props': version },
          peerDependencies: { clsx: '^2.1.1' },
          files: {
            'css-files/Menu.tsx': `import 'clsx'\n${source('Menu')}`,
            'css-files/Item.tsx': source('Item'),
          },
        },
        other: {
          version: '1.0.0',
          files: { 'css-files/Other.tsx': 'export const Other = 1\n' },
        },
      },
      libs: {
        props: { version, files: { 'src/props.ts': source('props') } },
      },
    }),
  }
}
const [first, second] = [release(1), release(2)]
const incoming = (registry: typeof first) =>
  registry['@maratus-registry/menu']!.files!['css-files/Menu.tsx']!

type Project = Awaited<ReturnType<typeof createProject>>

function newProject(files: Record<string, string> = {}) {
  return createProject({
    files: { 'maratus.json': JSON.stringify(config), ...files },
    packageManager: { registry: first },
  })
}

async function added() {
  const project = await newProject()
  expect(await project.run('add', 'menu')).toMatchObject({ exitCode: 0 })
  return project
}

const read = async (project: Project, path: string) =>
  (await project.readTree('src'))[path]

const edit = (project: Project, path: string, content: string) =>
  writeFile(join(project.root, path), content)

/** The files that the formatter was given after its first `skip` runs. */
async function formatted(project: Project, skip: number) {
  const runs = await project.records('formatter')
  return runs.slice(skip).flatMap(({ args }) => args.map(slashed))
}

const slashed = (text: string) => text.replaceAll('\\', '/')

async function installs(project: Project) {
  const records = await project.records('package-manager')
  return records.filter(({ cwd }) => cwd === project.root)
}

/** What the project holds at `menu` before the second `add`. */
const states = {
  missing: (project: Project) => rm(join(project.root, menu)),
  'the incoming text': (project: Project, next: typeof first) =>
    edit(project, menu, incoming(next)),
  'as add left it': async () => {},
  'changed by the person': (project: Project) => edit(project, menu, 'mine\n'),
}

const rules: Array<{
  disk: keyof typeof states
  next: 'the same' | 'changed'
  flag?: ' with --overwrite'
  outcome: 'written' | 'left' | 'blocked'
}> = [
  { disk: 'missing', next: 'the same', outcome: 'written' },
  { disk: 'missing', next: 'changed', outcome: 'written' },
  { disk: 'the incoming text', next: 'the same', outcome: 'left' },
  { disk: 'the incoming text', next: 'changed', outcome: 'left' },
  { disk: 'as add left it', next: 'the same', outcome: 'left' },
  { disk: 'as add left it', next: 'changed', outcome: 'written' },
  { disk: 'changed by the person', next: 'the same', outcome: 'left' },
  { disk: 'changed by the person', next: 'changed', outcome: 'blocked' },
  ...(['the same', 'changed'] as const).map((next) => ({
    disk: 'changed by the person' as const,
    next,
    flag: ' with --overwrite' as const,
    outcome: 'written' as const,
  })),
  {
    disk: 'as add left it',
    next: 'the same',
    flag: ' with --overwrite',
    outcome: 'left',
  },
]

test.concurrent.each(rules.map((rule) => ({ flag: '', ...rule })))(
  'PRD-011 a file $disk, with an incoming file $next, is $outcome$flag',
  async ({ disk, next, flag, outcome }) => {
    await using project = await added()
    const registry = next === 'changed' ? second : first
    await project.setPackageManager({ registry })
    await states[disk](project, registry)
    const before = await project.readTree('.')
    const runs = (await project.records('formatter')).length

    const flags = flag ? ['--overwrite'] : []
    const result = await project.run('add', 'menu', ...flags)

    const after = await project.readTree('.')
    if (outcome === 'blocked') {
      expect(result.exitCode).not.toBe(0)
      expect(slashed(result.stderr)).toContain(menu)
      expect(result.stderr).toContain('--overwrite')
      expect(after).toEqual(before)
      return
    }
    expect(result).toMatchObject({ exitCode: 0, stderr: '' })
    const given = await formatted(project, runs)
    if (outcome === 'written') {
      expect(after[menu]).toBe(incoming(registry) + marked)
      expect(given).toContain(menu)
    } else {
      expect(after[menu]).toBe(before[menu]!)
      expect(given).not.toContain(menu)
    }
  },
)

const unrecorded = [
  { name: 'blocks', flags: [], exitCode: 1, content: 'mine\n' },
  {
    name: 'replaces, with --overwrite,',
    flags: ['--overwrite'],
    exitCode: 0,
    content: incoming(first) + marked,
  },
]

test.concurrent.each(unrecorded)(
  'PRD-011 $name a file that add did not write',
  async ({ flags, exitCode, content }) => {
    await using project = await newProject({ [menu]: 'mine\n' })

    const result = await project.run('add', 'menu', ...flags)

    expect(result.exitCode).toBe(exitCode)
    expect(await read(project, menu)).toBe(content)
  },
)

test.concurrent('PRD-011 takes over a file that already holds the incoming text', async () => {
  await using project = await newProject({ [menu]: incoming(first) })

  expect(await project.run('add', 'menu')).toMatchObject({ exitCode: 0 })
  expect(await read(project, menu)).toBe(incoming(first))

  await project.setPackageManager({ registry: second })
  expect(await project.run('add', 'menu')).toMatchObject({ exitCode: 0 })
  expect(await read(project, menu)).toBe(incoming(second) + marked)
})

test.concurrent('PRD-011 lists every blocked file, and installs and writes nothing', async () => {
  await using project = await added()
  await project.setPackageManager({ registry: second })
  await edit(project, menu, 'mine\n')
  await edit(project, lib, 'mine too\n')
  await edit(project, 'package.json', '{}')
  const before = await project.readTree('.')
  const installed = (await installs(project)).length

  const result = await project.run('add', 'menu')

  expect(result.exitCode).not.toBe(0)
  for (const path of [menu, lib]) {
    expect(slashed(result.stderr)).toContain(path)
  }
  expect(slashed(result.stderr)).not.toContain(item)
  expect(await project.readTree('.')).toEqual(before)
  expect(await installs(project)).toHaveLength(installed)
})

test.concurrent('PRD-011 PRD-012 declares what a file that is left alone imports', async () => {
  await using project = await added()
  await edit(project, menu, 'mine\n')
  await edit(project, 'package.json', '{}')

  expect(await project.run('add', 'menu')).toMatchObject({ exitCode: 0 })

  expect(await read(project, menu)).toBe('mine\n')
  expect(await project.readJson('package.json')).toEqual({
    dependencies: { clsx: '^2.1.1' },
  })
})

test.concurrent('PRD-011 does not count CRLF line endings as a change', async () => {
  await using project = await added()
  const text = (await read(project, menu))!
  await edit(project, menu, text.replaceAll('\n', '\r\n'))
  await project.setPackageManager({ registry: second })

  expect(await project.run('add', 'menu')).toMatchObject({ exitCode: 0 })

  expect(await read(project, menu)).toBe(incoming(second) + marked)
})

test.concurrent('PRD-011 remembers the components that a later add does not touch', async () => {
  await using project = await added()
  expect(await project.run('add', 'other')).toMatchObject({ exitCode: 0 })
  await project.setPackageManager({ registry: second })

  expect(await project.run('add', 'menu')).toMatchObject({ exitCode: 0 })

  const { components } = await project.readJson('maratus-components.json')
  expect(components).toEqual({
    menu: {
      package: '@maratus-registry/menu',
      version: '2.0.0',
      style: 'css-files',
    },
    other: {
      package: '@maratus-registry/other',
      version: '1.0.0',
      style: 'css-files',
    },
  })
  expect(await read(project, menu)).toBe(incoming(second) + marked)
})

test.concurrent('PRD-011 keeps the record beside the config file', async () => {
  await using project = await createProject({
    files: { 'app/maratus.json': JSON.stringify(config) },
    packageManager: { registry: first },
  })
  const add = () => project.run('-c', 'app/maratus.json', 'add', 'menu')

  expect(await add()).toMatchObject({ exitCode: 0 })

  const { files } = await project.readJson('app/maratus-components.json')
  expect(Object.keys(files)).toEqual([
    'src/components/menu/Item.tsx',
    'src/components/menu/Menu.tsx',
    'src/lib/props/props.ts',
  ])
  await project.setPackageManager({ registry: second })
  expect(await add()).toMatchObject({ exitCode: 0 })
})

test.concurrent('PRD-011 leaves the theme file out of the check', async () => {
  const theme = '@layer theme {\n  :root {\n    --mine: red;\n  }\n}\n'
  const themed = {
    ...first,
    ...registryOf({
      components: {
        menu: {
          version: '1.0.0',
          files: {
            'meta.json': JSON.stringify({ themeTokens: ['--ara-color'] }),
            'css-files/Menu.tsx': '',
          },
        },
      },
    }),
  }
  await using project = await createProject({
    files: {
      'maratus.json': JSON.stringify(config),
      'src/styles/maratus-theme.css': theme,
    },
    packageManager: { registry: themed },
  })

  expect(await project.run('add', 'menu')).toMatchObject({ exitCode: 0 })

  expect(await read(project, 'src/styles/maratus-theme.css')).toContain(
    '--ara-color',
  )
  const { files } = await project.readJson('maratus-components.json')
  expect(Object.keys(files)).toEqual([menu])
})

// One package cannot hold both where the file system ignores case, so each
// comes from its own component.
const collisions = [
  { of: 'two files', paths: ['Item.tsx', 'item.tsx'] },
  { of: 'a file and a folder', paths: ['Part', 'part/Item.tsx'] },
]

test.concurrent.each(collisions)(
  'PRD-011 refuses $of that differ only by case',
  async ({ paths: [one, other] }) => {
    const component = (path: string) => ({
      version: '1.0.0',
      files: { [`css-files/${path}`]: '' },
    })
    const components = { menu: component(one!), other: component(other!) }
    await using project = await createProject({
      files: {
        'maratus.json': JSON.stringify({
          ...config,
          layout: { kind: 'flat', barrel: false },
        }),
      },
      packageManager: { registry: registryOf({ components }) },
    })

    const result = await project.run('add', 'menu', 'other')

    expect(result.exitCode).toBe(1)
    expect(result.stderr).toContain('multiple files would use')
    expect(Object.keys(await project.readTree('.'))).toEqual(['maratus.json'])
  },
)

test.concurrent("PRD-011 does not replace another component's file without --overwrite", async () => {
  const component = (text: string) => ({
    version: '1.0.0',
    files: { 'css-files/Item.tsx': text },
  })
  const shared = 'src/components/Item.tsx'
  const flat = { ...config, layout: { kind: 'flat', barrel: false } }
  await using project = await createProject({
    files: { 'maratus.json': JSON.stringify(flat) },
    packageManager: {
      registry: registryOf({
        components: {
          menu: component('menu\n'),
          other: component('other\n'),
        },
      }),
    },
  })
  expect(await project.run('add', 'menu')).toMatchObject({ exitCode: 0 })
  const before = await project.readTree('.')

  const result = await project.run('add', 'other')

  expect(result.exitCode).toBe(1)
  expect(slashed(result.stderr)).toContain(shared)
  expect(await project.readTree('.')).toEqual(before)
  expect(await project.run('add', 'other', '--overwrite')).toMatchObject({
    exitCode: 0,
  })
  expect(await read(project, shared)).toBe(`other\n${marked}`)
  const { files } = await project.readJson('maratus-components.json')
  expect(files[shared].package).toBe('@maratus-registry/other')
})

const unusable = [
  { name: 'unreadable', record: '{', said: 'maratus-components.json' },
  {
    name: 'from a newer CLI',
    record: '{"version":99}',
    said: 'update @maratus/cli to the latest version',
  },
]

test.concurrent.each(unusable)(
  'PRD-011 stops at a record that is $name',
  async ({ record, said }) => {
    await using project = await newProject({
      'maratus-components.json': record,
    })
    const before = await project.readTree('.')

    const result = await project.run('add', 'menu', '--overwrite')

    expect(result.exitCode).not.toBe(0)
    expect(result.stderr).toContain('maratus-components.json')
    expect(result.stderr).toContain(said)
    expect(await project.readTree('.')).toEqual(before)
  },
)

const inTheWay = [
  {
    name: 'a folder',
    place: (path: string) => mkdir(path),
  },
  {
    name: 'a symlink',
    place: (path: string) => symlink(join(path, '../../../../keep'), path),
  },
]

test.concurrent.each(inTheWay)(
  'PRD-011 does not replace $name, even with --overwrite',
  async ({ place }) => {
    await using project = await newProject({ keep: 'mine\n' })
    await mkdir(join(project.root, menu, '..'), { recursive: true })
    await place(join(project.root, menu))

    const result = await project.run('add', 'menu', '--overwrite')

    expect(result.exitCode).not.toBe(0)
    expect(slashed(result.stderr)).toContain(menu)
    expect((await project.readTree('.'))['keep']).toBe('mine\n')
    expect(await read(project, item)).toBeUndefined()
  },
)
