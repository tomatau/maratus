// surface: maratus-add
import type { PackageManagerScenario } from './fakes/package-manager'
import { expect, test } from 'bun:test'
import { createProject } from './harness/project'
import { registryOf } from './harness/registry'

const registry = {
  clsx: { version: '2.1.1' },
  ...registryOf({
    components: {
      menu: {
        version: '1.0.0',
        peerDependencies: { clsx: '^2.1.1' },
        files: {
          'meta.json': JSON.stringify({ themeTokens: ['--ara-color'] }),
          'css-files/Menu.tsx': "import 'clsx'\n",
        },
      },
    },
  }),
}

const unix = process.platform !== 'win32'
const nothingChanged = 'interrupted; nothing was changed'

type Scenario = Omit<PackageManagerScenario, 'registry'>

function newProject(scenario: Scenario, { throughWrapper = false } = {}) {
  return createProject({
    throughWrapper,
    files: {
      'maratus.json': JSON.stringify({
        srcDir: 'src',
        componentsDir: 'components',
        packageManager: 'npm',
        formatCommand: 'path-format',
      }),
      'package.json': '{"name":"app"}\n',
    },
    packageManager: { registry, lockfile: 'package-lock.json', ...scenario },
  })
}

type Project = Awaited<ReturnType<typeof newProject>>

function isRunning(pid: number) {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

/** An orphan that was stopped may take a moment to be reaped. */
async function expectStopped(pids: number[]) {
  const deadline = Date.now() + 2_000
  while (pids.some(isRunning) && Date.now() < deadline) {
    await Bun.sleep(5)
  }
  expect(pids.filter(isRunning)).toEqual([])
}

/** The project is as it was, and nothing of the run is left behind. */
async function expectUndone(
  project: Project,
  before: Awaited<ReturnType<Project['snapshot']>>,
  pids: number[],
) {
  await expectStopped(pids)
  expect(await project.temporaryFiles()).toEqual([])
  expect(await project.snapshot()).toEqual(before)
}

const points: Array<{ during: string; scenario: Scenario }> = [
  {
    during: 'the manifest fetch',
    scenario: { waitsOn: { asked: '@maratus/manifest' } },
  },
  {
    during: 'the package fetch',
    scenario: { waitsOn: { asked: '@maratus-registry/menu' } },
  },
  { during: 'the project install', scenario: { waitsOn: { asked: 'clsx' } } },
  { during: 'the formatter', scenario: { formatterWaits: true } },
]

test.concurrent.each(points)(
  'PRD-029 undoes everything on Ctrl-C during $during',
  async ({ scenario }) => {
    await using project = await newProject(scenario)
    const before = await project.snapshot()
    const terminal = project.runInTerminal('add', 'menu')
    const { pids } = await project.waiting(terminal.exited)

    terminal.type('\x03')

    expect(await terminal.exited).toBe(130)
    expect(await terminal.output()).toContain(nothingChanged)
    await expectUndone(project, before, pids)
  },
)

test('PRD-029 the npm wrapper waits for the undo on Ctrl-C', async () => {
  await using project = await newProject(
    { waitsOn: { asked: 'clsx' } },
    { throughWrapper: true },
  )
  const before = await project.snapshot()
  const terminal = project.runInTerminal('add', 'menu')
  const { pids } = await project.waiting(terminal.exited)

  terminal.type('\x03')

  expect(await terminal.exited).toBe(130)
  expect(await terminal.output()).toContain(nothingChanged)
  await expectUndone(project, before, pids)
})

// Sent to the wrapper alone, so that it has to pass the signal on.
test.skipIf(!unix).concurrent.each(['SIGTERM', 'SIGINT', 'SIGHUP'] as const)(
  'PRD-029 the npm wrapper passes %s on, and waits for the undo',
  async (signal) => {
    await using project = await newProject(
      { waitsOn: { asked: 'clsx' } },
      { throughWrapper: true },
    )
    const before = await project.snapshot()
    const running = project.start('add', 'menu')
    const { pids } = await project.waiting(running.exited)

    running.kill(signal)

    const result = await running.result
    expect(result).toMatchObject({ exitCode: 130 })
    expect(result.stderr).toContain(nothingChanged)
    await expectUndone(project, before, pids)
  },
)

// Sent to `maratus` alone, so that it has to stop the child itself.
const signals = [
  ...points.map((point) => ({ ...point, signal: 'SIGTERM' as const })),
  { ...points[2]!, signal: 'SIGINT' as const },
  { ...points[2]!, signal: 'SIGHUP' as const },
]

test.skipIf(!unix).concurrent.each(signals)(
  'PRD-029 undoes everything on $signal during $during',
  async ({ scenario, signal }) => {
    await using project = await newProject(scenario)
    const before = await project.snapshot()
    const running = project.start('add', 'menu')
    const { pids } = await project.waiting(running.exited)

    running.kill(signal)

    const result = await running.result
    expect(result).toMatchObject({ exitCode: 130 })
    expect(result.stderr).toContain(nothingChanged)
    expect(result.stderr).not.toContain('warning')
    await expectUndone(project, before, pids)
  },
)

test.skipIf(!unix)("PRD-029 stops the child's own child too", async () => {
  await using project = await newProject({
    waitsOn: { asked: 'clsx', withChild: true },
  })
  const before = await project.snapshot()
  const running = project.start('add', 'menu')
  const { pids } = await project.waiting(running.exited)
  expect(pids).toHaveLength(2)

  running.kill('SIGTERM')

  expect(await running.result).toMatchObject({ exitCode: 130 })
  await expectUndone(project, before, pids)
})

// Windows only: at a Unix terminal, no group holds the child's own child.
test.skipIf(unix)(
  "PRD-029 stops a child's child that ignores Ctrl-C",
  async () => {
    await using project = await newProject({
      waitsOn: { asked: 'clsx', withChild: true, childIgnoresInterrupt: true },
    })
    const before = await project.snapshot()
    const terminal = project.runInTerminal('add', 'menu')
    const { pids } = await project.waiting(terminal.exited)

    terminal.type('\x03')

    expect(await terminal.exited).toBe(130)
    await expectUndone(project, before, pids)
  },
)

test.skipIf(!unix)(
  'PRD-029 kills a child that ignores SIGTERM, despite a second interrupt',
  async () => {
    await using project = await newProject({
      waitsOn: { asked: 'clsx', ignoringTerm: true },
    })
    const before = await project.snapshot()
    const running = project.start('add', 'menu')
    const { pids } = await project.waiting(running.exited)

    running.kill('SIGTERM')
    await project.waiting(running.exited, 1)
    running.kill('SIGTERM')

    const result = await running.result
    expect(result).toMatchObject({ exitCode: 130 })
    expect(result.stderr).toContain(nothingChanged)
    await expectUndone(project, before, pids)
  },
)

// No child to stop: the prompt is waiting for keys.
test.skipIf(!unix).concurrent.each(['SIGTERM', 'SIGHUP'] as const)(
  'PRD-029 ends on %s at the picker, with nothing left behind',
  async (signal) => {
    await using project = await newProject({})
    const before = await project.snapshot()
    const terminal = project.runInTerminal('add')
    await terminal.shows('Select components to add')

    terminal.kill(signal)

    expect(await terminal.exited).not.toBe(0)
    expect(await project.temporaryFiles()).toEqual([])
    expect(await project.snapshot()).toEqual(before)
  },
)
