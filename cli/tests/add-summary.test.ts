// surface: maratus-add
import { expect, test } from 'bun:test'
import { createProject } from './harness/project'
import { registryOf } from './harness/registry'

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

function projectWith(files: Record<string, string> = {}) {
  return createProject({
    files: {
      'maratus.json': JSON.stringify({
        srcDir: 'src',
        componentsDir: 'components',
      }),
      'package.json': '{"name":"app"}\n',
      ...files,
    },
    packageManager: { registry },
  })
}

type Project = Awaited<ReturnType<typeof projectWith>>

/** A successful run's output, with `/` between the folders of a path. */
async function added(project: Project) {
  const result = await project.run('add', 'button')
  expect(result).toMatchObject({ exitCode: 0 })
  return result.stdout.replaceAll('\\', '/')
}

test.concurrent('PRD-012 PRD-034 lists what it wrote and installed', async () => {
  await using project = await projectWith()

  const output = await added(project)

  for (const text of [
    'Button',
    'src/components/button/Button.tsx',
    'props',
    'src/lib/props/props.ts',
    'clsx@^2.1.1',
    'Theme file created',
    themePath,
    '@import',
  ]) {
    expect(output).toContain(text)
  }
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

  expect(output).not.toContain('Button')
  expect(output).not.toContain('Theme file')
})
