// surface: maratus-init
import { expect, test } from 'bun:test'
import { createProject } from './harness/project'
import { colourCode } from './harness/terminal'

const defaults = {
  srcDir: 'src',
  componentsDir: 'components',
  libDir: 'lib',
  themeDir: 'styles',
  formatCommand: ':',
  layout: { kind: 'nested', barrel: false },
  filenames: {
    lib: 'kebab-case',
    hooks: 'kebab-case',
    components: 'match-export',
  },
  style: 'css-files',
}

test.concurrent('PRD-020 saves the default config without a terminal', async () => {
  await using project = await createProject()

  expect(await project.run('init')).toMatchObject({ exitCode: 0 })

  expect(await project.readJson('maratus.json')).toEqual(defaults)
})

test.concurrent('PRD-020 saves the default config in a terminal with --yes', async () => {
  await using project = await createProject()

  expect(await project.runInTerminal('init', '--yes').exited).toBe(0)

  expect(await project.readJson('maratus.json')).toEqual(defaults)
})

test.concurrent('PRD-024 stops at an existing config file', async () => {
  await using project = await createProject({
    files: { 'maratus.json': '{ "componentsDir": "mine" }' },
  })

  const result = await project.run('init', '--yes')

  expect(result.exitCode).not.toBe(0)
  expect(result.stderr).toContain('maratus.json')
  expect(await project.readJson('maratus.json')).toEqual({
    componentsDir: 'mine',
  })
})

test.concurrent('PRD-024 replaces an existing config file with --overwrite', async () => {
  await using project = await createProject({
    files: { 'maratus.json': '{ "componentsDir": "mine" }' },
  })

  expect(await project.run('init', '--yes', '--overwrite')).toMatchObject({
    exitCode: 0,
  })

  expect(await project.readJson('maratus.json')).toEqual(defaults)
})

test.concurrent('PRD-026 lists the flags of init', async () => {
  await using project = await createProject()

  const { exitCode, stdout } = await project.run('init', '--help')

  expect(exitCode).toBe(0)
  expect(stdout).toContain('--yes')
  expect(stdout).toContain('--overwrite')
})

test.concurrent.each(['--config-file', '-c'])(
  'PRD-027 takes the config file from %s over MARATUS_CONFIG_FILE',
  async (flag) => {
    await using project = await createProject({
      env: { MARATUS_CONFIG_FILE: 'from-variable.json' },
    })

    expect(
      await project.run('init', '--yes', flag, 'config/from-flag.json'),
    ).toMatchObject({ exitCode: 0 })

    expect(await project.readTree('.')).toEqual({
      'config/from-flag.json': expect.any(String),
    })
  },
)

test.concurrent('PRD-030 prints no colour codes for init into a pipe', async () => {
  await using project = await createProject()

  const { stdout } = await project.run('init', '--help')

  expect(stdout).not.toMatch(colourCode)
})

// The Rust CLI has no prompts yet.
test.todo('PRD-021 saves the answers to the prompts', async () => {
  await using project = await createProject({
    files: { 'app/helpers/': '', 'app/look/': '', 'app/widgets/': '' },
  })
  const init = project.runInTerminal('init')

  // Source, components, lib, theme, layout, then style.
  for (const answer of [
    'app',
    'widgets',
    'helpers',
    'look',
    'flat',
    'tailwind-css',
  ]) {
    await init.shows(answer)
    init.type(`${answer}\r`)
  }

  expect(await init.exited).toBe(0)
  expect(await project.readJson('maratus.json')).toMatchObject({
    srcDir: 'app',
    componentsDir: 'widgets',
    libDir: 'helpers',
    themeDir: 'look',
    layout: { kind: 'flat' },
    style: 'tailwind-css',
  })
})
