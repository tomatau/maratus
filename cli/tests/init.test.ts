// surface: maratus-init
import { expect, test } from 'bun:test'
import { createProject } from './harness/project'

test.concurrent('PRD-021 saves the answers to the prompts', async () => {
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
