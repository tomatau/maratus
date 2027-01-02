// surface: maratus-add
import { expect, test } from 'bun:test'
import { stat } from 'node:fs/promises'
import { relative } from 'node:path'
import { createProject } from './harness/project'
import { registryOf } from './harness/registry'

const config = {
  srcDir: 'src',
  componentsDir: 'components',
  packageManager: 'npm',
}

// A component that needs a lib, so one fetch follows another.
const registry = registryOf({
  components: {
    button: {
      version: '1.0.0',
      dependencies: { '@maratus-lib/props': '1.0.0' },
      files: { 'css-files/Button.tsx': 'export const Button = 1\n' },
    },
  },
  libs: {
    props: {
      version: '1.0.0',
      dependencies: { '@maratus-lib/development': '1.0.0' },
      files: { 'src/props.ts': 'export const props = 1\n' },
    },
    development: {
      version: '1.0.0',
      files: { 'src/warn.ts': 'export const warn = 1\n' },
    },
  },
})

const managers = [
  { manager: 'npm', scheme: '' },
  { manager: 'bun', scheme: '' },
  { manager: 'pnpm', scheme: '' },
  { manager: 'yarn', scheme: '' },
  { manager: 'deno', scheme: 'npm:' },
]

test.concurrent.each(managers)(
  'PRD-014 fetches with $manager when the config names it, outside the project',
  async ({ manager, scheme }) => {
    await using project = await createProject({
      files: {
        'maratus.json': JSON.stringify({ ...config, packageManager: manager }),
        // Another's lockfile does not count.
        [manager === 'bun' ? 'yarn.lock' : 'bun.lock']: '',
      },
      packageManager: { registry },
    })

    expect(await project.run('add', 'button')).toMatchObject({ exitCode: 0 })

    const fetches = await project.records('package-manager')
    const [{ cwd, args }] = fetches
    expect(args).toContainEqual(
      expect.stringMatching(new RegExp(`^${scheme}@maratus/manifest`)),
    )
    expect(fetches.map((fetch) => [fetch.name, fetch.cwd])).toEqual(
      fetches.map(() => [manager, cwd]),
    )
    expect(relative(project.root, cwd)).toStartWith('..')
    await expect(stat(cwd)).rejects.toMatchObject({ code: 'ENOENT' })
  },
)

test.concurrent('PRD-014 stops when the config names no package manager', async () => {
  const files = {
    'maratus.json': JSON.stringify({ ...config, packageManager: undefined }),
    'bun.lock': '',
  }
  await using project = await createProject({
    files,
    packageManager: { registry },
  })

  const result = await project.run('add', 'button')

  expect(result.exitCode).not.toBe(0)
  for (const text of [
    'maratus.json',
    'packageManager',
    ...managers.map((m) => m.manager),
  ]) {
    expect(result.stderr).toContain(text)
  }
  expect(await project.records('package-manager')).toEqual([])
  expect(await project.readTree('.')).toEqual(files)
})

/** A `menu` with an import to rewrite, and an npm package to install. */
const rewritten = {
  clsx: { version: '2.1.1' },
  ...registryOf({
    components: {
      menu: {
        version: '1.0.0',
        peerDependencies: { clsx: '^2.1.1' },
        files: {
          'css-files/Menu.tsx': "import 'clsx'\nexport * from './MenuItem'\n",
          'css-files/MenuItem.tsx': 'export const MenuItem = 1\n',
        },
      },
    },
  }),
}

test.concurrent('NFR-005 shows each external command under --debug', async () => {
  await using project = await createProject({
    files: {
      'maratus.json': JSON.stringify({
        ...config,
        formatCommand: 'path-format',
      }),
    },
    packageManager: { registry: rewritten },
  })

  const { exitCode, stdout, stderr } = await project.run(
    '--debug',
    'add',
    'menu',
  )

  expect(exitCode).toBe(0)
  const shown = stdout + stderr
  const fetches = await project.records('package-manager')
  expect(fetches.map(({ cwd }) => cwd)).toContain(project.root)
  const formats = await project.records('formatter')
  expect(formats).not.toBeEmpty()
  for (const { name, args } of [...fetches, ...formats]) {
    for (const word of [name, ...args]) {
      expect(shown).toContain(word)
    }
  }
  expect(await project.records('codemod-runner')).not.toBeEmpty()
  expect(shown).toContain('maratus-codemod-runner')
})

/** A runner that its package manager links no program for. */
const unlinked = {
  ...registry,
  ...rewritten,
  '@maratus/codemod-runner': {
    version: '1.0.0',
    files: {
      'dist/cli.mjs': `
import { readFileSync } from 'node:fs'
const { files } = JSON.parse(readFileSync(process.argv[2], 'utf8'))
process.stdout.write(JSON.stringify({ files }))
`,
    },
  },
}

const fallbacks = [
  {
    name: 'a package outside node_modules',
    manager: 'pnpm',
    add: 'button',
    said: 'reading @maratus-lib/props from node_modules/.pnpm',
    packages: registry,
  },
  {
    name: 'a codemod runner without a link',
    manager: 'npm',
    add: 'menu',
    said: 'codemods will run through node',
    packages: unlinked,
  },
]

test.concurrent.each(fallbacks)(
  'NFR-005 says under --debug why it falls back to $name',
  async ({ manager, add, said, packages }) => {
    await using project = await createProject({
      files: {
        'maratus.json': JSON.stringify({ ...config, packageManager: manager }),
      },
      packageManager: { registry: packages },
    })

    const result = await project.run('--debug', 'add', add)

    expect(result.exitCode).toBe(0)
    expect(result.stderr).toContain(said)
  },
)
