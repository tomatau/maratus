// surface: maratus-add
// NFR-004: CI runs these on every published platform.
import { expect, test } from 'bun:test'
import { createProject } from './harness/project'
import { registryOf } from './harness/registry'

const config = {
  srcDir: 'src',
  componentsDir: 'components',
  packageManager: 'npm',
}

/** The component and lib files in the project. */
async function written(project: Awaited<ReturnType<typeof createProject>>) {
  return {
    ...(await project.readTree('src/components')),
    ...(await project.readTree('src/lib')),
  }
}

// `field` needs `button`, both need `props`, and `props` needs `development`.
const sharedDependencies = registryOf({
  components: {
    button: {
      version: '1.0.0',
      dependencies: { '@maratus-lib/props': '1.0.0' },
      files: {
        'css-files/Button.tsx': 'export const Button = 1\n',
        'css-files/Button.test.tsx': 'export const tested = 1\n',
        'css-files/Button.test-d.tsx': 'export const typed = 1\n',
      },
    },
    field: {
      version: '1.0.0',
      dependencies: {
        '@maratus-registry/button': '1.0.0',
        '@maratus-lib/props': '1.0.0',
      },
      files: { 'css-files/Field.tsx': 'export const Field = 1\n' },
    },
  },
  libs: {
    props: {
      version: '1.0.0',
      dependencies: { '@maratus-lib/development': '1.0.0' },
      files: {
        'src/props.ts': 'export const props = 1\n',
        'src/props.test.ts': 'export const tested = 1\n',
      },
    },
    development: {
      version: '1.0.0',
      files: { 'src/warn.ts': 'export const warn = 1\n' },
    },
  },
})

test.concurrent('PRD-003 copies every component and lib needed, once each, without tests', async () => {
  await using project = await createProject({
    files: { 'maratus.json': JSON.stringify(config) },
    packageManager: { registry: sharedDependencies },
  })

  const result = await project.run('add', 'field', 'button', 'field')

  expect(result).toMatchObject({ exitCode: 0 })
  expect(await written(project)).toEqual({
    'src/components/button/Button.tsx': 'export const Button = 1\n',
    'src/components/field/Field.tsx': 'export const Field = 1\n',
    'src/lib/props/props.ts': 'export const props = 1\n',
    'src/lib/development/warn.ts': 'export const warn = 1\n',
  })
})

test.concurrent('PRD-005 writes imports of declared dependencies and copied files', async () => {
  // Only the first two lines import anything.
  const source = String.raw`import 'react/jsx-runtime'
import './MenuItem'
// import 'commented'
/* export * from 'commented' */
const text = "import 'quoted'"
const quote = /['"]/g
export const Menu = () => <p>Don't import 'prose'</p>
`
  await using project = await createProject({
    files: { 'maratus.json': JSON.stringify(config) },
    packageManager: {
      registry: {
        react: { version: '19.2.0' },
        ...registryOf({
          components: {
            menu: {
              version: '1.0.0',
              peerDependencies: { react: '^19.0.0' },
              files: {
                'css-files/Menu.tsx': source,
                'css-files/MenuItem.tsx': '',
              },
            },
          },
        }),
      },
    },
  })

  expect(await project.run('add', 'menu')).toMatchObject({ exitCode: 0 })

  expect(await project.readTree('src/components')).toEqual({
    'src/components/menu/Menu.tsx': source,
    'src/components/menu/MenuItem.tsx': '',
  })
})

const styled = registryOf({
  components: {
    button: {
      version: '1.0.0',
      dependencies: { '@maratus-lib/props': '1.0.0' },
      files: Object.fromEntries(
        ['css-files', 'css-modules', 'tailwind-css'].flatMap((style) => {
          const css =
            style === 'css-modules' ? 'button.module.css' : 'button.css'
          return [
            [`${style}/Button.tsx`, style],
            [`${style}/${css}`, style],
            [`${style}/useButton.ts`, 'export function useButton() {}'],
            [`${style}/index.ts`, ''],
          ]
        }),
      ),
    },
  },
  libs: {
    props: {
      version: '1.0.0',
      files: { 'src/index.ts': '', 'src/mergeRefs.ts': '' },
    },
  },
})

const options = [
  {
    name: 'the default options',
    options: {},
    style: 'css-files',
    written: [
      'components/button/Button.css',
      'components/button/Button.tsx',
      'components/button/use-button.ts',
      'lib/props/merge-refs.ts',
    ],
  },
  {
    name: 'css-modules with barrels and the other file names',
    options: {
      style: 'css-modules',
      layout: { kind: 'nested', barrel: true },
      filenames: {
        components: 'kebab-case',
        hooks: 'match-export',
        lib: 'match-export',
      },
    },
    style: 'css-modules',
    written: [
      'components/button/button.module.css',
      'components/button/button.tsx',
      'components/button/index.ts',
      'components/button/useButton.ts',
      'lib/props/index.ts',
      'lib/props/mergeRefs.ts',
    ],
  },
  {
    name: 'a flat layout, where only libs keep barrels',
    options: {
      style: 'tailwind-css',
      layout: { kind: 'flat', barrel: true },
    },
    style: 'tailwind-css',
    written: [
      'components/Button.css',
      'components/Button.tsx',
      'components/use-button.ts',
      'lib/props/index.ts',
      'lib/props/merge-refs.ts',
    ],
  },
]

test.concurrent.each(options)(
  'PRD-004 writes the files chosen by $name',
  async (row) => {
    await using project = await createProject({
      files: { 'maratus.json': JSON.stringify({ ...config, ...row.options }) },
      packageManager: { registry: styled },
    })

    const result = await project.run('add', 'button')

    expect(result).toMatchObject({ exitCode: 0 })
    const tree = await written(project)
    expect(Object.keys(tree).sort()).toEqual(
      row.written.map((path) => `src/${path}`),
    )
    const component = Object.keys(tree).find((path) => path.endsWith('.tsx'))!
    expect(tree[component]).toBe(row.style)
  },
)

test.concurrent('PRD-026 lists the flags of add in its help', async () => {
  await using project = await createProject()

  const { exitCode, stdout } = await project.run('add', '--help')

  expect(exitCode).toBe(0)
  expect(stdout).toContain('COMPONENT')
  expect(stdout).toContain('--overwrite')
  expect(stdout).toContain('--config-file')
})

test.concurrent.each(['-c', '--config-file'])(
  'PRD-027 takes the config file from %s over MARATUS_CONFIG_FILE',
  async (flag) => {
    await using project = await createProject({
      files: {
        'app/theme.json': JSON.stringify({ ...config, componentsDir: 'ui' }),
      },
      env: { MARATUS_CONFIG_FILE: 'missing.json' },
      packageManager: { registry: sharedDependencies },
    })

    const result = await project.run(flag, 'app/theme.json', 'add', 'button')

    expect(result).toMatchObject({ exitCode: 0 })
    expect(Object.keys(await project.readTree('app/src/ui'))).toEqual([
      'app/src/ui/button/Button.tsx',
    ])
  },
)
