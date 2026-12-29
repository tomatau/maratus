// surface: maratus-add
import { expect, test } from 'bun:test'
import { createProject } from './harness/project'
import { registryOf } from './harness/registry'

const meta = JSON.stringify({ themeTokens: [], componentTokens: [] })

// `field` needs `button`, and both need `props`, which needs `development`.
const sharedDependencies = registryOf({
  components: {
    button: {
      version: '1.0.0',
      dependencies: { '@maratus-lib/props': '1.0.0' },
      files: {
        'meta.json': meta,
        'css-files/Button.tsx': 'export const Button = 1\n',
        'css-files/Button.css': '.button {}\n',
      },
    },
    field: {
      version: '1.0.0',
      dependencies: {
        '@maratus-registry/button': '1.0.0',
        '@maratus-lib/props': '1.0.0',
      },
      files: {
        'meta.json': meta,
        'css-files/Field.tsx': 'export const Field = 1\n',
        'css-files/Field.css': '.field {}\n',
      },
    },
  },
  libs: {
    props: {
      version: '1.0.0',
      dependencies: { '@maratus-lib/development': '1.0.0' },
      files: {
        'src/props.ts': 'export const props = 1\n',
        'src/props.test.ts': 'export const propsTest = 1\n',
      },
    },
    development: {
      version: '1.0.0',
      files: {
        'src/warn.ts': 'export const warn = 1\n',
        'src/warn.test.ts': 'export const warnTest = 1\n',
      },
    },
  },
})

const config = {
  srcDir: 'src',
  componentsDir: 'components',
  libDir: 'lib',
  themeDir: 'styles',
  layout: { kind: 'nested', barrel: false },
  style: 'css-files',
}

// The Rust CLI has no `add` yet.
test.todo('PRD-003 copies a component with every component and lib it needs', async () => {
  await using project = await createProject({
    files: {
      'package.json': '{}',
      'maratus.json': JSON.stringify(config),
    },
    packageManager: { registry: sharedDependencies },
  })

  expect(await project.run('add', 'field')).toMatchObject({ exitCode: 0 })

  expect({
    ...(await project.readTree('src/components')),
    ...(await project.readTree('src/lib')),
  }).toEqual({
    'src/components/button/Button.tsx': 'export const Button = 1\n',
    'src/components/button/Button.css': '.button {}\n',
    'src/components/field/Field.tsx': 'export const Field = 1\n',
    'src/components/field/Field.css': '.field {}\n',
    'src/lib/props/props.ts': 'export const props = 1\n',
    'src/lib/development/warn.ts': 'export const warn = 1\n',
  })
})
