// surface: maratus-add
import { expect, test } from 'bun:test'
import { createProject } from './harness/project'
import { registryOf } from './harness/registry'
import { colourCode } from './harness/terminal'

const themePath = 'src/styles/maratus-theme.css'
const registry = {
  clsx: { version: '2.1.1' },
  ...registryOf({
    components: {
      button: {
        version: '1.0.0',
        dependencies: { '@maratus-lib/props': '1.0.0' },
        peerDependencies: { clsx: '^2.1.1' },
        files: {
          'meta.json': JSON.stringify({ themeTokens: ['--ara-color'] }),
          'css-files/Button.tsx': "import 'clsx'\n",
        },
      },
    },
    libs: {
      props: { version: '1.0.0', files: { 'src/props.ts': '' } },
    },
  }),
}

function projectWith(
  files: Record<string, string> = {},
  env: Record<string, string> = {},
) {
  return createProject({
    env,
    files: {
      'maratus.json': JSON.stringify({
        srcDir: 'src',
        componentsDir: 'components',
        packageManager: 'npm',
      }),
      'package.json': '{"name":"app"}\n',
      ...files,
    },
    packageManager: { registry },
  })
}

type Project = Awaited<ReturnType<typeof projectWith>>

/** A successful run without a terminal. Its output has `/` in paths. */
async function added(project: Project) {
  const result = await project.run('add', 'button')
  expect(result).toMatchObject({ exitCode: 0, stderr: '' })
  return result.stdout.replaceAll('\\', '/')
}

test.concurrent('PRD-012 PRD-034 PRD-036 lists what it wrote and installed, with no progress', async () => {
  await using project = await projectWith()

  const output = await added(project)

  expect(output).toBe(`
Installed components
▸ Button
  • src/components/button/Button.tsx

Installed lib dependencies
▸ props
  • src/lib/props/props.ts

Installed packages
▸ clsx@^2.1.1

Theme file created
▸ ${themePath}

Add an @import for maratus-theme.css in your stylesheet entrypoint.
`)
})

test.concurrent('PRD-034 says that it updated a theme file', async () => {
  await using project = await projectWith({
    [themePath]: '@layer theme { :root { --mine: red; } }\n',
  })

  const output = await added(project)

  expect(output).toContain('Theme file updated')
  expect(output).not.toContain('@import')
})

test.concurrent('PRD-034 lists nothing that an earlier run wrote', async () => {
  await using project = await projectWith()
  await added(project)

  const output = await added(project)

  expect(output).toBe('Everything is already up to date.\n')
})

/** Whether the last SGR code in `output` sets a foreground colour. */
function endsInColour(output: string) {
  // oxlint-disable-next-line no-control-regex -- an escape is what it matches.
  const last = [...output.matchAll(/\x1b\[([0-9;]*)m/g)].at(-1)
  return /(^|;)(3[0-8]|9[0-7])(;|$)/.test(last?.[1] ?? '')
}

const terminals: Array<{ name: string; env: Record<string, string> }> = [
  { name: 'with colour', env: {} },
  { name: 'with NO_COLOR', env: { NO_COLOR: '1' } },
  { name: 'with colour forced', env: { CLICOLOR_FORCE: '1' } },
]

test.concurrent.each(terminals)(
  'PRD-030 PRD-036 names the running step in a terminal $name',
  async ({ env }) => {
    await using project = await projectWith({}, env)
    const add = project.runInTerminal('add', 'button')

    expect(await add.exited).toBe(0)

    const output = await add.output()
    expect(Bun.stripANSI(output)).toContain('Installing packages')
    const coloured = env.NO_COLOR === undefined
    expect(colourCode.test(output)).toBe(coloured)
    // The summary's title, which the step's colour would otherwise stand for.
    // Windows' terminal may put codes of its own between colour and title.
    const at = output.indexOf('Installed components')
    expect(at, JSON.stringify(output)).toBeGreaterThan(0)
    const before = output.slice(0, at)
    expect(
      endsInColour(before),
      `before the title: ${JSON.stringify(before.slice(-200))}`,
    ).toBe(coloured)
  },
)
