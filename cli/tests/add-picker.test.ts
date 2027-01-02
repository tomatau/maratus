// surface: maratus-add
import { expect, test } from 'bun:test'
import { createProject } from './harness/project'
import { registryOf } from './harness/registry'
import { colourCode } from './harness/terminal'

const enter = '\r'
const space = ' '
const down = '\x1b[B'
const escape = '\x1b'
const interrupt = '\x03'
const title = 'Select components to add'

const component = (name: string) => ({
  version: '1.0.0',
  files: { [`css-files/${name}.tsx`]: 'export {}\n' },
})
// Listed by name, so `item` comes first.
const registry = registryOf({
  components: { menu: component('Menu'), item: component('Item') },
})
const config = JSON.stringify({
  srcDir: 'src',
  componentsDir: 'components',
  packageManager: 'npm',
})
const item = 'src/components/item/Item.tsx'
const menu = 'src/components/menu/Menu.tsx'

function projectWith(env: Record<string, string> = {}) {
  return createProject({
    files: { 'maratus.json': config },
    packageManager: { registry },
    env,
  })
}

const picks = [
  { name: 'the first', keys: space, added: [item] },
  { name: 'the second', keys: down + space, added: [menu] },
  { name: 'both', keys: space + down + space, added: [item, menu] },
  { name: 'the one typed', keys: 'men' + space, added: [menu] },
]

test.concurrent.each(picks)(
  'PRD-018 adds $name of the offered components',
  async ({ keys, added }) => {
    await using project = await projectWith()
    const add = project.runInTerminal('add')

    await add.shows(title)
    add.type(keys + enter)

    expect(await add.exited).toBe(0)
    expect(Object.keys(await project.readTree('src')).sort()).toEqual(added)
  },
)

const refusals = [
  { name: 'Esc', keys: escape, message: 'cancelled' },
  { name: 'Ctrl-C', keys: interrupt, message: 'cancelled' },
  { name: 'Enter alone', keys: enter, message: 'no components were selected' },
]

test.concurrent.each(refusals)(
  'PRD-018 writes nothing after $name',
  async ({ keys, message }) => {
    await using project = await projectWith()
    const add = project.runInTerminal('add')

    await add.shows(title)
    add.type(keys)

    expect(await add.exited).not.toBe(0)
    expect(Bun.stripANSI(await add.output())).toContain(message)
    expect(await project.readTree('.')).toEqual({ 'maratus.json': config })
  },
)

test.concurrent('PRD-019 lists the components when it cannot ask', async () => {
  await using project = await projectWith()

  const result = await project.run('add')

  expect(result.exitCode).not.toBe(0)
  expect(result.stderr).toContain('item, menu')
  expect(await project.readTree('.')).toEqual({ 'maratus.json': config })
})

test.concurrent('NFR-002 adds named components without a terminal', async () => {
  await using project = await projectWith()

  expect(await project.run('add', 'menu')).toMatchObject({ exitCode: 0 })

  expect(Object.keys(await project.readTree('src'))).toEqual([menu])
})

test.concurrent('NFR-002 asks nothing in a terminal for named components', async () => {
  await using project = await projectWith()

  const add = project.runInTerminal('add', 'menu')

  expect(await add.exited).toBe(0)
  expect(Object.keys(await project.readTree('src'))).toEqual([menu])
})

test.concurrent('PRD-030 prints no colour codes in the picker with NO_COLOR', async () => {
  await using project = await projectWith({ NO_COLOR: '1' })
  const add = project.runInTerminal('add')

  await add.shows(title)
  add.type(space + enter)

  expect(await add.exited).toBe(0)
  expect(await add.output()).not.toMatch(colourCode)
})
