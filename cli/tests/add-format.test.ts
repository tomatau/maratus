// surface: maratus-add
import { expect, test } from 'bun:test'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { installShim } from './fakes/shim'
import { createProject } from './harness/project'
import { registryOf } from './harness/registry'
import { colourCode } from './harness/terminal'

const marked = '/* formatted */\n'

function menuWith(files: Record<string, string>) {
  return registryOf({
    components: { menu: { version: '1.0.0', files } },
  })
}
const registry = menuWith({
  'meta.json': JSON.stringify({ themeTokens: ['--ara-color'] }),
  'css-files/Menu.tsx': 'export const Menu = 1\n',
})
const written = ['src/components/menu/Menu.tsx', 'src/styles/maratus-theme.css']

function projectWith(
  formatCommand: string | undefined,
  packageManager: object = {},
  files: Record<string, string> = {},
) {
  return createProject({
    files: {
      'maratus.json': JSON.stringify({
        srcDir: 'src',
        componentsDir: 'components',
        packageManager: 'npm',
        formatCommand,
      }),
      ...files,
    },
    packageManager: { registry, ...packageManager },
  })
}

/** Paths as a test writes them, whichever way the platform's lean. */
const slashed = (paths: string[]) =>
  paths.map((path) => path.replaceAll('\\', '/'))

test.concurrent('PRD-017 formats the written files, by paths from the project', async () => {
  await using project = await projectWith('path-format --write')

  const result = await project.run('add', 'menu')

  expect(result).toMatchObject({ exitCode: 0, stderr: '' })
  const runs = await project.records('formatter')
  expect(runs.map(({ cwd }) => cwd)).toEqual([project.root])
  const [flag, ...paths] = runs[0].args
  expect([flag, ...slashed(paths)]).toEqual(['--write', ...written])
  const tree = await project.readTree('src')
  for (const path of written) {
    expect(tree[path]).toEndWith(marked)
  }
})

test.concurrent('PRD-017 leaves out a theme file it did not write', async () => {
  const theme = '@layer theme {\n  :root {\n    --ara-color: red;\n  }\n}\n'
  await using project = await projectWith(
    'path-format',
    {},
    { 'src/styles/maratus-theme.css': theme },
  )

  expect(await project.run('add', 'menu')).toMatchObject({ exitCode: 0 })

  const [{ args }] = await project.records('formatter')
  expect(slashed(args)).toEqual(['src/components/menu/Menu.tsx'])
})

// Each word reaches the program as written, with no shell to read it.
const commands = [
  { command: `path-format "a b" 'c d'`, args: ['a b', 'c d'] },
  { command: `path-format --config="a b"`, args: ['--config=a b'] },
  { command: String.raw`path-format C:\my\dir`, args: [String.raw`C:\my\dir`] },
  { command: `  path-format   "it's"  `, args: ["it's"] },
  { command: 'path-format ; $HOME', args: [';', '$HOME'] },
]

test.concurrent.each(commands)(
  'PRD-017 splits $command into words',
  async ({ command, args }) => {
    await using project = await projectWith(command)

    expect(await project.run('add', 'menu')).toMatchObject({ exitCode: 0 })

    const [run] = await project.records('formatter')
    expect(run.args.slice(0, -written.length)).toEqual(args)
  },
)

const places = [
  { name: "the project's own", folder: '.' },
  { name: "a parent folder's", folder: '..' },
]

test.concurrent.each(places)(
  'PRD-017 runs a program from $name node_modules',
  async ({ folder }) => {
    await using project = await projectWith('project-format')
    const bin = join(project.root, folder, 'node_modules', '.bin')
    await mkdir(bin, { recursive: true })
    await installShim(bin, 'project-format')

    const result = await project.run('add', 'menu')

    expect(result).toMatchObject({ exitCode: 0, stderr: '' })
    const [run] = await project.records('formatter')
    expect(run).toMatchObject({ from: bin, cwd: project.root })
  },
)

test.concurrent('PRD-017 prefers the program in node_modules to one on PATH', async () => {
  await using project = await projectWith('path-format')
  const bin = join(project.root, 'node_modules', '.bin')
  await mkdir(bin, { recursive: true })
  await installShim(bin, 'path-format')

  expect(await project.run('add', 'menu')).toMatchObject({ exitCode: 0 })

  const runs = await project.records('formatter')
  expect(runs.map(({ from }) => from)).toEqual([bin])
})

test.concurrent('PRD-017 splits a long list of files over several runs', async () => {
  const names = Array.from(
    { length: 150 },
    (_, at) => `part-${String(at).padStart(3, '0')}-${'x'.repeat(40)}.tsx`,
  )
  await using project = await projectWith('path-format', {
    registry: menuWith(
      Object.fromEntries(names.map((name) => [`css-files/${name}`, ''])),
    ),
  })

  const result = await project.run('add', 'menu')

  expect(result).toMatchObject({ exitCode: 0, stderr: '' })
  const runs = await project.records('formatter')
  expect(runs.length).toBeGreaterThan(1)
  for (const { args } of runs) {
    expect(args.join(' ').length).toBeLessThan(7_000)
  }
  expect(slashed(runs.flatMap(({ args }) => args))).toEqual(
    names.map((name) => `src/components/menu/${name}`),
  )
})

const idle = [
  { name: 'no formatCommand', command: undefined },
  { name: 'an empty one', command: '' },
  { name: 'a colon', command: ':' },
]

test.concurrent.each(idle)(
  'PRD-017 runs nothing for $name',
  async ({ command }) => {
    await using project = await projectWith(command)

    const result = await project.run('add', 'menu')

    expect(result).toMatchObject({ exitCode: 0, stderr: '' })
    expect(await project.records('formatter')).toEqual([])
  },
)

const failures = [
  {
    name: 'a program that fails',
    command: 'path-format --write',
    said: ['looked at your files', 'could not format them'],
  },
  { name: 'a missing program', command: 'nonesuch-format', said: [] },
  {
    name: 'an unbalanced quote',
    command: 'path-format "a b',
    said: ['quote'],
  },
]

test.concurrent.each(failures)(
  'PRD-017 PRD-030 warns and keeps the files after $name',
  async ({ command, said }) => {
    await using project = await projectWith(command, { formatterFails: true })

    const result = await project.run('add', 'menu')

    expect(result.exitCode).toBe(0)
    for (const text of ['warning', command, ...said]) {
      expect(result.stderr).toContain(text)
    }
    expect(result.stdout + result.stderr).not.toMatch(colourCode)
    const tree = await project.readTree('src')
    expect(Object.keys(tree).sort()).toEqual(written)
  },
)
