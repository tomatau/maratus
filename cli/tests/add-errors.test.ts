// surface: maratus-add
import { expect, test } from 'bun:test'
import { stat } from 'node:fs/promises'
import { createProject } from './harness/project'
import { registryOf } from './harness/registry'

const config = {
  srcDir: 'src',
  componentsDir: 'components',
  packageManager: 'npm',
}
const files = { 'maratus.json': JSON.stringify(config) }

/** A registry whose `menu` component has this one source file. */
function menuWith(source: string) {
  return registryOf({
    components: {
      menu: { version: '1.0.0', files: { 'css-files/Menu.tsx': source } },
    },
  })
}
const registry = menuWith('export const Menu = 1\n')

test.concurrent('PRD-028 says to run maratus init when there is no config', async () => {
  await using project = await createProject({ packageManager: { registry } })

  const result = await project.run('add', 'menu')

  expect(result.exitCode).not.toBe(0)
  expect(result.stderr).toContain('maratus init')
  expect(await project.readTree('.')).toEqual({})
})

const temporaryFolders = [
  { name: 'inside the project', folder: '.', said: 'inside the project' },
  { name: 'that is missing', folder: 'absent', said: 'absent' },
]

test.concurrent.each(temporaryFolders)(
  'PRD-010 names a temporary folder $name, and changes nothing',
  async ({ folder, said }) => {
    await using project = await createProject({
      files,
      packageManager: { registry },
      env: { TMPDIR: folder, TMP: folder, TEMP: folder },
    })

    const result = await project.run('add', 'menu')

    expect(result.exitCode).toBe(1)
    expect(result.stderr).toContain('for temporary files')
    expect(result.stderr).toContain(said)
    expect(await project.readTree('.')).toEqual(files)
  },
)

const invalidValues = [
  { key: 'style', options: { style: 'sass' } },
  { key: 'packageManager', options: { packageManager: 'other' } },
  { key: 'componentsDir', options: { componentsDir: 5 } },
  { key: 'layout.barrel', options: { layout: { barrel: 'yes' } } },
  { key: 'layout.kind', options: { layout: { kind: 'sideways' } } },
  {
    key: 'filenames.components',
    options: { filenames: { components: 'sponge-case' } },
  },
  { key: 'filenames.hooks', options: { filenames: { hooks: 'sponge-case' } } },
  { key: 'filenames.lib', options: { filenames: { lib: 'sponge-case' } } },
]

test.concurrent.each(invalidValues)(
  'PRD-008 stops at a bad $key and names it',
  async ({ key, options }) => {
    await using project = await createProject({
      files: { 'maratus.json': JSON.stringify({ ...config, ...options }) },
      packageManager: { registry },
    })

    const result = await project.run('add', 'menu')

    expect(result.exitCode).not.toBe(0)
    expect(result.stderr).toContain(key)
    expect(await project.records('package-manager')).toEqual([])
  },
)

test.concurrent('PRD-006 asks for an upgrade before fetching for a newer manifest', async () => {
  const newer = {
    ...registry,
    '@maratus/manifest': {
      version: '1.0.0',
      files: { 'dist/index.json': '{"version":99}' },
    },
  }
  await using project = await createProject({
    files,
    packageManager: { registry: newer },
  })

  const result = await project.run('add', 'menu')

  expect(result.exitCode).not.toBe(0)
  expect(result.stderr).toContain('update @maratus/cli to the latest version')
  const fetches = await project.records('package-manager')
  expect(fetches).toHaveLength(1)
  await expect(stat(fetches[0].cwd)).rejects.toMatchObject({ code: 'ENOENT' })
  expect(await project.readTree('.')).toEqual(files)
})

test.concurrent('PRD-007 names an unknown component and writes no known one', async () => {
  await using project = await createProject({
    files,
    packageManager: { registry },
  })

  const result = await project.run('add', 'menu', 'nonesuch')

  expect(result.exitCode).not.toBe(0)
  expect(result.stderr).toContain('nonesuch')
  expect(await project.readTree('.')).toEqual(files)
})

const unresolved = [
  {
    name: 'a re-export of an unlisted lib',
    specifier: '@maratus-lib/other',
    statement: 'export { other } from',
  },
  {
    name: 'an unlisted internal package',
    specifier: '@maratus-component/item',
    statement: 'import',
  },
  {
    name: 'a missing project file',
    specifier: './missing',
    statement: 'import',
  },
  {
    name: 'an undeclared npm package',
    specifier: '@unrelated/widgets/popup',
    statement: 'import',
  },
]

test.concurrent.each(unresolved)(
  'PRD-001 PRD-005 stops at $name, naming it and its file',
  async ({ specifier, statement }) => {
    await using project = await createProject({
      files,
      packageManager: { registry: menuWith(`${statement} '${specifier}'\n`) },
    })

    const result = await project.run('add', 'menu')

    expect(result.exitCode).not.toBe(0)
    expect(result.stderr).toContain(specifier)
    expect(result.stderr).toContain('Menu.tsx')
    expect(await project.readTree('.')).toEqual(files)
  },
)

const badReplies = [
  { codemodFailure: 'failure', said: 'refused its input' },
  { codemodFailure: 'failure-on-stdout', said: 'explained on stdout' },
  { codemodFailure: 'malformed', said: 'cannot read reply' },
  { codemodFailure: 'extra-file', said: 'missing none; extra ../../extra.ts' },
  {
    codemodFailure: 'no-files',
    said: 'missing Menu.tsx; extra none',
  },
] as const

test.concurrent.each(badReplies)(
  'PRD-009 names the codemod after a bad reply: $codemodFailure',
  async ({ codemodFailure, said }) => {
    await using project = await createProject({
      files,
      packageManager: {
        registry: menuWith("export { Menu } from './Menu'\n"),
        codemodFailure,
      },
    })

    const result = await project.run('add', 'menu')

    expect(result.exitCode).not.toBe(0)
    expect(result.stderr).toContain('rewrite-relative-imports')
    expect(result.stderr).toContain(said)
    expect(await project.readTree('.')).toEqual(files)
  },
)
