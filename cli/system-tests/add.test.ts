// surface: maratus-add
import { expect, test } from 'bun:test'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { readRepoContext } from '@maratus/utils'
import { checkImports } from './imports'

const { repoConfig, repoRoot } = await readRepoContext(import.meta.url)
const TMP = join(repoRoot, 'tmp')
const MANIFEST = join(
  repoRoot,
  repoConfig.workspaces.packages.path,
  'maratus-manifest/dist/index.json',
)
const TSC = join(repoRoot, 'node_modules/.bin/tsc')

const CONFIGS = [
  {
    style: 'css-files',
    layout: { kind: 'nested', barrel: true },
    naming: 'match-export',
  },
  {
    style: 'css-modules',
    layout: { kind: 'nested', barrel: false },
    naming: 'kebab-case',
  },
  {
    style: 'tailwind-css',
    layout: { kind: 'flat', barrel: false },
    naming: 'match-export',
  },
]

const TSCONFIG = {
  extends: '@maratus/dotfiles/tsconfig',
  compilerOptions: { noEmit: true, noUncheckedSideEffectImports: true },
  include: ['src'],
}

test.each(CONFIGS)(
  'SYS-002 all components typecheck with $style',
  async ({ style, layout, naming }) => {
    const binary = process.env.MARATUS_BIN
    if (!binary)
      throw new Error('set MARATUS_BIN to the maratus binary under test')
    const { components } = await Bun.file(MANIFEST).json()
    const names = Object.keys(components)
    await mkdir(TMP, { recursive: true })
    const project = await mkdtemp(join(TMP, 'maratus-system-'))

    try {
      const config = join(project, 'maratus.json')
      const filenames = { lib: naming, hooks: naming, components: naming }
      await Bun.write(
        config,
        JSON.stringify({
          style,
          layout,
          filenames,
          srcDir: 'src',
          componentsDir: 'components',
        }),
      )
      await run([resolve(binary), '-c', config, 'add', ...names])
      const record = await Bun.file(
        join(project, 'maratus-components.json'),
      ).json()
      expect(Object.keys(record.components).sort()).toEqual(names.sort())
      await typecheck(project, style)
    } finally {
      await rm(project, { recursive: true, force: true })
    }
  },
  60_000,
)

async function typecheck(project: string, style: string) {
  const src = join(project, 'src')
  if (style !== 'css-modules') {
    // TypeScript cannot load stylesheets; check their paths separately.
    await Bun.write(join(src, 'styles.d.ts'), "declare module '*.css' {}\n")
  }
  const config = join(project, 'tsconfig.json')
  await Bun.write(config, JSON.stringify(TSCONFIG))
  await checkImports(src)
  await run([TSC, '-p', config])
}

async function run([command, ...args]: [string, ...string[]]) {
  const process = Bun.spawn([command, ...args], {
    cwd: repoRoot,
    stdin: 'ignore',
    stdout: 'inherit',
    stderr: 'inherit',
  })
  const status = await process.exited
  if (status !== 0) throw new Error(`${command} exited with status ${status}`)
}
