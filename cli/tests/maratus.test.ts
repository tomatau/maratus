// surface: maratus
import { expect, test } from 'bun:test'
import { binaryUnderTest, createProject } from './harness/project'
import { colourCode } from './harness/terminal'
import { runWrapperOn } from './harness/wrapper'

test.concurrent('PRD-025 prints help when run with no arguments', async () => {
  await using project = await createProject()

  const { exitCode, stdout } = await project.run()

  expect(exitCode).toBe(0)
  expect(stdout).toContain('init')
  expect(stdout).toContain('--config-file')
})

test.concurrent('PRD-030 prints no colour codes into a pipe', async () => {
  await using project = await createProject()

  const { stdout } = await project.run()

  expect(stdout).not.toMatch(colourCode)
})

test.concurrent('PRD-030 prints no colour codes in a terminal when NO_COLOR is set', async () => {
  await using project = await createProject({ env: { NO_COLOR: '1' } })

  const output = await project.runInTerminal().output()

  expect(output).toContain('Usage')
  expect(output).not.toMatch(colourCode)
})

test.concurrent('the npm package tells an Intel Mac it is not supported', async () => {
  const { exitCode, stderr } = await runWrapperOn('darwin', 'x64')

  expect(exitCode).toBe(1)
  expect(stderr).toContain('Maratus CLI does not support darwin-x64.')
})

test.concurrent('NFR-001 the gzipped binary stays under 1.5 MB', async () => {
  const binary = await Bun.file(binaryUnderTest()).bytes()

  const size = Bun.gzipSync(binary, { level: 9 }).byteLength

  console.log(`gzipped binary: ${size} bytes`)
  expect(size).toBeLessThan(1_500_000)
})
