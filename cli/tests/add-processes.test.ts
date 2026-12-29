// surface: maratus-add
import { expect, test } from 'bun:test'
import { stat } from 'node:fs/promises'
import { relative } from 'node:path'
import { createProject } from './harness/project'
import { registryOf } from './harness/registry'

const config = { srcDir: 'src', componentsDir: 'components' }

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

const lockfiles = [
  { lockfile: '', manager: 'npm', scheme: '' },
  { lockfile: 'package-lock.json', manager: 'npm', scheme: '' },
  { lockfile: 'bun.lock', manager: 'bun', scheme: '' },
  { lockfile: 'bun.lockb', manager: 'bun', scheme: '' },
  { lockfile: 'pnpm-lock.yaml', manager: 'pnpm', scheme: '' },
  { lockfile: 'yarn.lock', manager: 'yarn', scheme: '' },
  { lockfile: 'deno.lock', manager: 'deno', scheme: 'npm:' },
]

test.concurrent.each(lockfiles)(
  'PRD-014 fetches with $manager for lockfile "$lockfile", outside the project',
  async ({ lockfile, manager, scheme }) => {
    await using project = await createProject({
      files: {
        'maratus.json': JSON.stringify(config),
        ...(lockfile && { [lockfile]: '' }),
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

test.concurrent('NFR-005 shows each external command under --debug', async () => {
  await using project = await createProject({
    files: { 'maratus.json': JSON.stringify(config) },
    packageManager: {
      registry: registryOf({
        components: {
          menu: {
            version: '1.0.0',
            files: {
              'css-files/Menu.tsx': "export * from './MenuItem'\n",
              'css-files/MenuItem.tsx': 'export const MenuItem = 1\n',
            },
          },
        },
      }),
    },
  })

  const { exitCode, stdout, stderr } = await project.run(
    '--debug',
    'add',
    'menu',
  )

  expect(exitCode).toBe(0)
  const shown = stdout + stderr
  const fetches = await project.records('package-manager')
  for (const { name, args } of fetches) {
    for (const word of [name, ...args]) {
      expect(shown).toContain(word)
    }
  }
  expect(await project.records('codemod-runner')).not.toBeEmpty()
  expect(shown).toContain('maratus-codemod-runner')
})
