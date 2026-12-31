// surface: maratus
import { expect, test } from 'bun:test'
import { chmod, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { binaryUnderTest, createProject } from './harness/project'
import { colourCode } from './harness/terminal'
import { installWrapper, platformBinary, runWrapperOn } from './harness/wrapper'

test.concurrent('PRD-025 prints help when run with no arguments', async () => {
  await using project = await createProject()

  const { exitCode, stdout } = await project.run()

  expect(exitCode).toBe(0)
  expect(stdout).toContain('init')
  expect(stdout).toContain('--config-file')
})

const pipes: Array<{ name: string; env: Record<string, string> }> = [
  { name: 'a pipe', env: {} },
  { name: 'a pipe with colour forced', env: { CLICOLOR_FORCE: '1' } },
]

test.concurrent.each(pipes)(
  'PRD-030 prints no colour codes into $name',
  async ({ env }) => {
    await using project = await createProject({ env })

    const { stdout } = await project.run()

    expect(stdout).not.toMatch(colourCode)
  },
)

test.concurrent('PRD-030 keeps colour in a terminal with colour forced', async () => {
  await using project = await createProject({ env: { CLICOLOR_FORCE: '1' } })

  const output = await project.runInTerminal().output()

  expect(output).toMatch(colourCode)
})

test.concurrent('PRD-030 prints no colour codes in a terminal when NO_COLOR is set', async () => {
  await using project = await createProject({ env: { NO_COLOR: '1' } })

  const output = await project.runInTerminal().output()

  expect(output).toContain('Usage')
  expect(output).not.toMatch(colourCode)
})

test.concurrent('PRD-033 the npm package tells an Intel Mac it is not supported', async () => {
  const { exitCode, stderr } = await runWrapperOn('darwin', 'x64')

  expect(exitCode).toBe(1)
  expect(stderr).toContain('Maratus CLI does not support darwin-x64.')
})

const unstartable = [
  {
    name: 'a missing binary as not packaged',
    spoil: (binary: string) => rm(binary),
    said: ['not packaged yet', 'Expected executable at'],
  },
  {
    name: 'a binary it may not run, with its path and why',
    spoil: (binary: string) => chmod(binary, 0o644),
    said: ['cannot be run', join('bin', 'maratus'), 'EACCES'],
    // Windows has no permission to take away.
    skipped: process.platform === 'win32',
  },
  {
    name: 'a missing platform package as not installed',
    spoil: (binary: string) =>
      rm(dirname(dirname(binary)), { recursive: true }),
    said: ['not installed'],
  },
  {
    name: 'a platform package it cannot read, with why',
    spoil: (binary: string) =>
      writeFile(join(binary, '../../package.json'), '{"exports":{}}'),
    said: ['cannot read its package', 'package.json'],
  },
]

for (const { name, spoil, said, skipped } of unstartable) {
  test.skipIf(!!skipped)(`the npm package reports ${name}`, async () => {
    await using project = await createProject()
    const [node, script] = await installWrapper(project.root, binaryUnderTest())
    await spoil(platformBinary(project.root))

    const child = Bun.spawn([node!, script!], { stderr: 'pipe' })

    const stderr = await new Response(child.stderr).text()
    for (const text of said) {
      expect(stderr).toContain(text)
    }
    expect(await child.exited).toBe(1)
  })
}

// Only on macOS does Node throw this rather than emit it.
test.skipIf(process.platform !== 'darwin')(
  'the npm package reports a binary that cannot start',
  async () => {
    await using project = await createProject({ files: { junk: 'junk' } })
    const [node, script] = await installWrapper(
      project.root,
      join(project.root, 'junk'),
    )

    const child = Bun.spawn([node, script], { stderr: 'pipe' })

    expect(await new Response(child.stderr).text()).toBe('spawn ENOEXEC\n')
    expect(await child.exited).toBe(1)
  },
)

test.concurrent('NFR-001 the gzipped binary stays under 1.5 MB', async () => {
  const binary = await Bun.file(binaryUnderTest()).bytes()

  const size = Bun.gzipSync(binary, { level: 9 }).byteLength

  console.log(`gzipped binary: ${size} bytes`)
  expect(size).toBeLessThan(1_500_000)
})
