// surface: maratus-add
import { expect, test } from 'bun:test'
import { createProject } from './harness/project'
import { registryOf } from './harness/registry'

// Each imports an npm package, so a late stop would show as an install.
const themed = (themeTokens: string[]) => ({
  version: '1.0.0',
  peerDependencies: { clsx: '^2.1.1' },
  files: {
    'meta.json': JSON.stringify({ themeTokens }),
    'css-files/Menu.tsx': "import 'clsx'\n",
    'css-modules/Menu.tsx': "import 'clsx'\n",
    'tailwind-css/Menu.tsx': "import 'clsx'\n",
  },
})

// Two components that share a token.
const registry = {
  clsx: { version: '2.1.1' },
  ...registryOf({
    components: {
      menu: themed(['--ara-spacing', '--ara-color']),
      item: themed(['--ara-color']),
      plain: themed([]),
    },
  }),
}

const themePath = 'src/styles/maratus-theme.css'

function projectWith(style: string, theme?: string, options: object = {}) {
  return createProject({
    files: {
      'maratus.json': JSON.stringify({
        srcDir: 'src',
        componentsDir: 'components',
        packageManager: 'npm',
        style,
        ...options,
      }),
      ...(theme !== undefined && { [themePath]: theme }),
    },
    packageManager: { registry },
  })
}

const header = (block: string) => `/*
Maratus theme tokens for installed components.

Import this file into your stylesheet entrypoint so the tokens are included in your build.

Constraints:
- Keep this file to a single ${block}.
- Replace initial values with theme values for your project.
- Tokens left as initial are excluded from the final CSS output.
*/
`

const layered = `${header('@layer theme { :root { ... } } block')}@layer theme {
  :root {
    --ara-color: initial;
    --ara-spacing: initial;
  }
}
`

const styles = [
  { style: 'css-files', created: layered },
  { style: 'css-modules', created: layered },
  {
    style: 'tailwind-css',
    created: `${header('@theme inline block')}@theme inline {
  --ara-color: initial;
  --ara-spacing: initial;
}
`,
  },
]

test.concurrent.each(styles)(
  'PRD-015 creates the theme file for $style',
  async ({ style, created }) => {
    await using project = await projectWith(style)

    const result = await project.run('add', 'menu', 'item')

    expect(result).toMatchObject({ exitCode: 0 })
    expect((await project.readTree('src/styles'))[themePath]).toBe(created)
  },
)

const updates = [
  {
    name: 'adds only the missing token',
    style: 'tailwind-css',
    before:
      '@theme inline {\n  --ara-color : var(--blue, "a;}b");\n}\n.mine {}\n',
    after:
      '@theme inline {\n  --ara-color : var(--blue, "a;}b");\n  --ara-spacing: initial;\n}\n.mine {}\n',
  },
  {
    name: 'keeps a last declaration that has no semicolon',
    style: 'css-files',
    before: '@layer theme { :root { --ara-color: red } }\n',
    after:
      '@layer theme { :root { --ara-color: red; \n    --ara-spacing: initial;\n} }\n',
  },
  {
    name: 'counts a token named only in a comment as missing',
    style: 'tailwind-css',
    before:
      '@theme inline {\n  /* --ara-color: red; } */\n  --ara-spacing: 1px; /* last */\n}\n',
    after:
      '@theme inline {\n  /* --ara-color: red; } */\n  --ara-spacing: 1px; /* last */\n  --ara-color: initial;\n}\n',
  },
  {
    name: 'keeps Windows line endings',
    style: 'css-modules',
    before:
      '@layer theme {\r\n  :root {\r\n    --ara-color: red\r\n  }\r\n}\r\n',
    after:
      '@layer theme {\r\n  :root {\r\n    --ara-color: red;\r\n    --ara-spacing: initial;\r\n  }\r\n}\r\n',
  },
  {
    name: 'leaves a complete file alone',
    style: 'tailwind-css',
    before: '@theme   inline{--ara-color:red;--ara-spacing:1px}',
    after: '@theme   inline{--ara-color:red;--ara-spacing:1px}',
  },
]

test.concurrent.each(updates)(
  'PRD-015 $name',
  async ({ style, before, after }) => {
    await using project = await projectWith(style, before)

    const result = await project.run('add', 'menu')

    expect(result).toMatchObject({ exitCode: 0 })
    expect((await project.readTree('src/styles'))[themePath]).toBe(after)
  },
)

const places = [
  { themeDir: '.', path: 'src/maratus-theme.css' },
  { themeDir: 'look', path: 'src/look/maratus-theme.css' },
]

test.concurrent.each(places)(
  'PRD-015 finds the theme file for themeDir "$themeDir"',
  async ({ themeDir, path }) => {
    await using project = await projectWith('tailwind-css', undefined, {
      themeDir,
    })

    expect(await project.run('add', 'menu')).toMatchObject({ exitCode: 0 })

    expect(Object.keys(await project.readTree('src'))).toContain(path)
  },
)

test.concurrent('PRD-015 writes no theme file for components without tokens', async () => {
  await using project = await projectWith('css-files')

  expect(await project.run('add', 'plain')).toMatchObject({ exitCode: 0 })

  expect(Object.keys(await project.readTree('src'))).toEqual([
    'src/components/plain/Menu.tsx',
  ])
})

const unusable = [
  {
    name: 'no block',
    said: 'and has 0',
    style: 'css-files',
    theme: ':root { --ara-color: red; }\n',
  },
  {
    name: "another style's block",
    said: 'and has 0',
    style: 'css-modules',
    theme: '@theme inline {\n}\n',
  },
  {
    name: 'two blocks',
    said: 'and has 2',
    style: 'tailwind-css',
    theme: '@theme inline {\n}\n@theme inline {\n}\n',
  },
  {
    name: 'a block only in a comment',
    said: 'and has 0',
    style: 'tailwind-css',
    theme: '/* @theme inline {} */\n',
  },
  {
    name: 'an unclosed block',
    said: 'braces do not pair',
    style: 'tailwind-css',
    theme: '@theme inline {\n',
  },
]

test.concurrent.each(unusable)(
  'PRD-016 stops at a theme file with $name, before any change',
  async ({ style, theme, said }) => {
    await using project = await projectWith(style, theme)

    const result = await project.run('add', 'menu')

    expect(result.exitCode).not.toBe(0)
    expect(result.stderr).toContain('maratus-theme.css')
    expect(result.stderr).toContain(said)
    expect(Object.keys(await project.readTree('.')).sort()).toEqual([
      'maratus.json',
      themePath,
    ])
    expect((await project.readTree('.'))[themePath]).toBe(theme)
    const records = await project.records('package-manager')
    expect(records.filter(({ cwd }) => cwd === project.root)).toEqual([])
  },
)
