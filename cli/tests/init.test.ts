// surface: maratus-init
// NFR-004: CI runs these on every published platform.
import type { spawnInTerminal } from './harness/terminal'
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
  packageManager: 'npm',
}

/** A project where `npx` starts the binary, so that `init` finds npm. */
function npxProject({
  env,
  ...options
}: Parameters<typeof createProject>[0] = {}) {
  return createProject({
    ...options,
    env: { npm_config_user_agent: 'npm/11.6.0 node/v24.8.0', ...env },
  })
}

// The prompts, by title, in the order they are asked.
const prompts = [
  'Source directory',
  'Components directory',
  'Lib directory',
  'Theme directory',
  'Components layout',
  'Style mode',
  'Package manager',
]

const enter = '\r'
const up = '\x1b[A'
const down = '\x1b[B'
const escape = '\x1b'
const interrupt = '\x03'

/** Sends `keys[n]` to the nth prompt, once it is open. */
async function answer(
  init: ReturnType<typeof spawnInTerminal>,
  keys: string[],
) {
  for (const [at, typed] of keys.entries()) {
    await init.shows(prompts[at]!)
    init.type(typed)
  }
}

const everyFlag = [
  ['--src-dir', 'app'],
  ['--components-dir', 'widgets'],
  ['--lib-dir', 'helpers'],
  ['--theme-dir', 'look'],
  ['--layout', 'flat'],
  ['--style', 'tailwind-css'],
  ['--package-manager', 'deno'],
].flat()

const flagged = {
  ...defaults,
  srcDir: 'app',
  componentsDir: 'widgets',
  libDir: 'helpers',
  themeDir: 'look',
  layout: { kind: 'flat', barrel: false },
  style: 'tailwind-css',
  packageManager: 'deno',
}

test.concurrent('PRD-020 PRD-035 saves and shows the default config without a terminal', async () => {
  await using project = await npxProject()

  const result = await project.run('init')

  expect(result).toMatchObject({ exitCode: 0 })
  expect(await project.readJson('maratus.json')).toEqual(defaults)
  expect(result.stdout).toContain('maratus.json')
  expect(result.stdout).toContain((await project.readTree('.'))['maratus.json'])
})

test.concurrent('PRD-020 saves the default config in a terminal with --yes', async () => {
  await using project = await npxProject()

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
  await using project = await npxProject({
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
  for (const flag of [
    '--yes',
    '--overwrite',
    '--src-dir',
    '--components-dir',
    '--lib-dir',
    '--theme-dir',
    '--layout',
    '--style',
    '--package-manager',
  ]) {
    expect(stdout).toContain(flag)
  }
})

test.concurrent.each(['--config-file', '-c'])(
  'PRD-027 takes the config file from %s over MARATUS_CONFIG_FILE',
  async (flag) => {
    await using project = await npxProject({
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

test.concurrent.each(['--help', '--yes'])(
  'PRD-030 prints no colour codes for init %s into a pipe, even when forced',
  async (flag) => {
    await using project = await npxProject({ env: { CLICOLOR_FORCE: '1' } })

    const { exitCode, stdout } = await project.run('init', flag)

    expect(exitCode).toBe(0)
    expect(stdout).not.toMatch(colourCode)
  },
)

test.concurrent('PRD-021 saves the answers to the prompts', async () => {
  await using project = await npxProject()
  const init = project.runInTerminal('init')

  await answer(
    init,
    [
      'app',
      'widgets',
      'helpers',
      'look',
      // `flat`, `tailwind-css`, then `deno`, above `npm`.
      down,
      down + down,
      up,
    ].map((keys) => keys + enter),
  )

  expect(await init.exited).toBe(0)
  expect(await project.readJson('maratus.json')).toEqual(flagged)
})

test.concurrent.each(
  prompts.map((title, at) => ({
    title,
    at,
    // Both ways out, on a text prompt and on a list.
    key: at % 2 ? escape : interrupt,
  })),
)('PRD-022 saves nothing when $title is cancelled', async ({ at, key }) => {
  await using project = await createProject()
  const init = project.runInTerminal('init')

  await answer(init, [...Array<string>(at).fill(enter), key])

  expect(await init.exited).not.toBe(0)
  expect(await project.readTree('.')).toEqual({})
})

test.concurrent('PRD-021 PRD-022 takes the defaults for empty answers, and ignores text at a list', async () => {
  await using project = await npxProject()
  const init = project.runInTerminal('init')

  await answer(init, [
    enter,
    enter,
    enter,
    enter,
    'zzz' + down + enter,
    'zzz' + down + down + enter,
    // The first letter of another choice.
    'b' + enter,
  ])

  expect(await init.exited).toBe(0)
  expect(await project.readJson('maratus.json')).toEqual({
    ...defaults,
    layout: flagged.layout,
    style: flagged.style,
  })
})

test.concurrent('PRD-023 offers the directories that are not hidden, ignored, or node_modules, and takes a new name', async () => {
  await using project = await createProject({
    files: {
      // Enough of a repository for git to read its ignore rules.
      '.git/HEAD': 'ref: refs/heads/main\n',
      '.git/objects/': '',
      '.git/refs/': '',
      '.gitignore': 'z-ignored/\ndist/\n',
      'c-kept/.hidden/': '',
      'c-kept/dist/': '',
      'c-kept/cache/': '',
      'c-kept/node_modules/': '',
      'z-ignored/': '',
    },
  })
  const init = project.runInTerminal('init')
  // The last offered, wherever the cursor starts.
  const last = down.repeat(9) + enter

  await answer(init, [
    last,
    // A new name, though an offered one contains it.
    'com' + enter,
    // No hidden directory is offered, so this is a new name.
    'hid' + last,
    last,
    enter,
    enter,
    enter,
  ])

  expect(await init.exited).toBe(0)
  expect(await project.readJson('maratus.json')).toMatchObject({
    srcDir: 'c-kept',
    componentsDir: 'com',
    libDir: 'hid',
    // `dist` and `node_modules` sort after it, and only `dist` is ignored.
    themeDir: 'cache',
  })
})

test.concurrent('NFR-002 sets every prompted option by flag without a terminal', async () => {
  await using project = await createProject()

  expect(await project.run('init', ...everyFlag)).toMatchObject({
    exitCode: 0,
  })

  expect(await project.readJson('maratus.json')).toEqual(flagged)
})

const found = [
  { file: 'package-lock.json', agent: '', manager: 'npm' },
  { file: 'bun.lock', agent: '', manager: 'bun' },
  { file: 'bun.lockb', agent: '', manager: 'bun' },
  { file: 'pnpm-lock.yaml', agent: '', manager: 'pnpm' },
  { file: 'yarn.lock', agent: '', manager: 'yarn' },
  { file: 'deno.lock', agent: '', manager: 'deno' },
  { file: 'pnpm-lock.yaml', agent: 'npm/11.6.0', manager: 'pnpm' },
  // An app in a workspace has its lockfile above it, which is not searched.
  { file: '../yarn.lock', agent: 'pnpm/10.34.11 npm/?', manager: 'pnpm' },
  { file: '../yarn.lock', agent: 'npm/11.6.0 node/v24.8.0', manager: 'npm' },
  { file: '../yarn.lock', agent: 'bun/1.3.13 npm/?', manager: 'bun' },
  { file: '../bun.lock', agent: 'yarn/4.9.2 npm/?', manager: 'yarn' },
]

test.concurrent.each(found)(
  'PRD-037 saves $manager with $file, when started by "$agent"',
  async ({ file, agent, manager }) => {
    await using project = await createProject({
      files: { [file]: '' },
      env: { npm_config_user_agent: agent },
    })

    expect(await project.run('init')).toMatchObject({ exitCode: 0 })

    expect((await project.readJson('maratus.json')).packageManager).toBe(
      manager,
    )
  },
)

test.concurrent('PRD-037 takes --package-manager over the lockfile', async () => {
  await using project = await createProject({ files: { 'bun.lock': '' } })

  expect(await project.run('init', '--package-manager', 'pnpm')).toMatchObject({
    exitCode: 0,
  })

  expect((await project.readJson('maratus.json')).packageManager).toBe('pnpm')
})

test.concurrent('PRD-037 asks from the one it found', async () => {
  await using project = await createProject({ files: { 'yarn.lock': '' } })
  const init = project.runInTerminal('init')

  await answer(init, Array<string>(prompts.length).fill(enter))

  expect(await init.exited).toBe(0)
  expect((await project.readJson('maratus.json')).packageManager).toBe('yarn')
})

test.concurrent('PRD-037 asks when it found none', async () => {
  await using project = await createProject()
  const init = project.runInTerminal('init')

  await answer(init, [
    ...Array<string>(prompts.length - 1).fill(enter),
    down + enter,
  ])

  expect(await init.exited).toBe(0)
  expect((await project.readJson('maratus.json')).packageManager).toBe('deno')
})

test.concurrent.each(['', 'other/1.0.0 npm/?'])(
  'PRD-037 stops without a prompt when started by "%s" with no lockfile, and names the flag',
  async (agent) => {
    await using project = await createProject({
      env: { npm_config_user_agent: agent },
    })

    const result = await project.run('init', '--yes')

    expect(result.exitCode).not.toBe(0)
    expect(result.stderr).toContain('--package-manager')
    expect(await project.readTree('.')).toEqual({})
  },
)

test.concurrent('NFR-005 says under --debug that it chose what started it', async () => {
  await using project = await createProject({
    env: { npm_config_user_agent: 'pnpm/10.34.11' },
  })

  const { exitCode, stderr } = await project.run('--debug', 'init')

  expect(exitCode).toBe(0)
  expect(stderr).toContain('choosing pnpm, which started the command')
})

test.concurrent.each([{ extra: [] }, { extra: ['--yes'] }])(
  'NFR-002 asks nothing in a terminal for what flags set, with $extra',
  async ({ extra }) => {
    await using project = await createProject()

    const init = project.runInTerminal('init', ...everyFlag, ...extra)

    expect(await init.exited).toBe(0)
    expect(await project.readJson('maratus.json')).toEqual(flagged)
  },
)

test.concurrent.each([
  { flag: '--layout', value: 'round', allowed: ['nested', 'flat'] },
  {
    flag: '--style',
    value: 'sass',
    allowed: ['css-files', 'css-modules', 'tailwind-css'],
  },
  {
    flag: '--package-manager',
    value: 'other',
    allowed: ['bun', 'pnpm', 'npm', 'yarn', 'deno'],
  },
  // A directory may have any name but none.
  { flag: '--src-dir', value: '', allowed: ['a value is required'] },
  { flag: '--components-dir', value: '', allowed: ['a value is required'] },
  { flag: '--lib-dir', value: '', allowed: ['a value is required'] },
  { flag: '--theme-dir', value: '', allowed: ['a value is required'] },
])(
  'NFR-002 names $flag and what it allows for a bad value',
  async ({ flag, value, allowed }) => {
    await using project = await createProject()

    const result = await project.run('init', flag, value)

    expect(result.exitCode).not.toBe(0)
    for (const text of [flag, ...allowed]) {
      expect(result.stderr).toContain(text)
    }
    expect(await project.readTree('.')).toEqual({})
  },
)

test.concurrent('PRD-030 prints no colour codes in prompts with NO_COLOR', async () => {
  await using project = await createProject({ env: { NO_COLOR: '1' } })
  const init = project.runInTerminal('init')

  await answer(init, Array<string>(prompts.length).fill(enter))

  expect(await init.exited).toBe(0)
  const output = await init.output()
  expect(output).not.toMatch(colourCode)
  // Colour is not all that parts a title from its hint.
  // Windows' terminal puts codes of its own between two writes.
  expect(Bun.stripANSI(output)).toContain('Source directory - Parent directory')
})

const repository = {
  '.git/HEAD': 'ref: refs/heads/main\n',
  '.git/objects/': '',
  '.git/refs/': '',
}

const ignoreRules = [
  { name: 'outside a repository', git: {}, explains: true },
  { name: 'with nothing ignored', git: repository, explains: false },
]

test.concurrent.each(ignoreRules)(
  'NFR-005 explains under --debug when git cannot name ignored folders, $name',
  async ({ git, explains }) => {
    await using project = await createProject({
      files: { ...git, 'kept/': '' },
    })
    const init = project.runInTerminal('--debug', 'init')

    await answer(init, Array<string>(prompts.length).fill(enter))

    expect(await init.exited).toBe(0)
    const output = Bun.stripANSI(await init.output())
    expect(output).toContain('check-ignore')
    expect(output.includes('git cannot say which are ignored')).toBe(explains)
  },
)
