// surface: maratus-add
import { expect, test } from 'bun:test'
import { join } from 'node:path'
import { readRepoContext } from '@maratus/utils'
import {
  linkCodemods,
  localArtifacts,
  localWorkspaces,
} from './fixtures/local-workspaces'
import { createProject } from './harness/project'
import { registryOf } from './harness/registry'

const packageJson = '{ "name": "local-repo" }\n'
const lockfile = 'original lockfile\n'
const files: Record<string, string> = {
  ...localWorkspaces,
  'demo/maratus.json': JSON.stringify({ srcDir: 'src', componentsDir: 'ui' }),
  'package.json': packageJson,
  'bun.lock': lockfile,
}
const args = ['-c', 'demo/maratus.json', 'add', 'button']
const button = 'src/ui/button/Button.tsx'
const lib = 'src/lib/props/props.ts'

test.concurrent('PRD-031 writes a repository component and lib without running a package manager', async () => {
  await using project = await createProject({
    files,
    packageManager: {
      registry: { clsx: { version: '2.1.1' } },
      lockfile: 'bun.lock',
    },
  })

  await linkCodemods(project.root)

  const result = await project.run(...args)

  expect(result).toMatchObject({ exitCode: 0, stderr: '' })
  expect(await project.readTree('demo/src')).toMatchObject({
    [`demo/${button}`]: `import 'clsx'
import './helper.ts'
import '../../lib/props/props'
export const Button = 1
`,
    [`demo/${lib}`]: 'export const props = 1\n',
    'demo/src/styles/maratus-theme.css':
      expect.stringContaining('--button-bg:'),
  })
  expect(await project.readJson('demo/maratus-components.json')).toMatchObject({
    components: {
      button: { package: '@maratus-registry/button', version: '1.2.3' },
    },
    files: {
      [button]: { package: '@maratus-registry/button' },
      [lib]: { package: '@maratus-lib/props' },
    },
  })
  expect(await project.records('package-manager')).toEqual([])
  expect(await project.snapshot()).toMatchObject({
    'package.json': packageJson,
    'bun.lock': lockfile,
  })
})

test.concurrent('NFR-005 reports node without a fallback for local codemods', async () => {
  await using project = await createProject({ files })
  await linkCodemods(project.root)

  const result = await project.run(...args, '--debug')

  expect(result.exitCode).toBe(0)
  expect(result.stderr).toMatch(/^debug: in .*: node \[/m)
  expect(result.stderr).not.toContain('codemods will run through node')
})

test.concurrent('PRD-031 copies local packages with incompatible npm ranges', async () => {
  const props = '@maratus-lib/props'
  await using project = await createProject({
    files: {
      ...files,
      'helpers/props-source/package.json': JSON.stringify({
        name: props,
        version: '1.2.3',
        peerDependencies: { clsx: '^1.0.0' },
      }),
      'helpers/props-source/src/props.ts': "import 'clsx'\n",
    },
  })
  await linkCodemods(project.root)

  const result = await project.run(...args)

  expect(result).toMatchObject({ exitCode: 0, stderr: '' })
  expect(await project.readTree('demo/src')).toMatchObject({
    [`demo/${button}`]: expect.stringContaining("import 'clsx'"),
    [`demo/${lib}`]: "import 'clsx'\n",
  })
  expect(await project.records('package-manager')).toEqual([])
})

test.concurrent('PRD-031 names a missing repository workspace path instead of fetching from npm', async () => {
  const repo = localWorkspaces['repo.yml'].replace(
    '    path: built/ui',
    '    folder: built/ui',
  )
  await using project = await createProject({
    files: { ...files, 'repo.yml': repo },
  })
  const before = await project.snapshot()

  const result = await project.run(...args)

  expect(result.exitCode).not.toBe(0)
  expect(result.stderr).toContain('workspaces.registry.path')
  expect(await project.snapshot()).toEqual(before)
  expect(await project.records('package-manager')).toEqual([])
})

test.concurrent("PRD-031 fetches from npm beside another project's repo.yml", async () => {
  await using project = await createProject({
    files: {
      ...files,
      'repo.yml': 'workspaces:\n  apps:\n    path: apps\n',
      'demo/maratus.json': JSON.stringify({
        srcDir: 'src',
        componentsDir: 'ui',
        packageManager: 'bun',
      }),
    },
    packageManager: {
      registry: registryOf({
        components: {
          button: { version: '1.0.0', files: { 'css-files/Button.tsx': '' } },
        },
      }),
    },
  })

  const result = await project.run(...args)

  expect(result).toMatchObject({ exitCode: 0 })
  expect(await project.records('package-manager')).not.toEqual([])
})

test.concurrent('PRD-031 reads the checked-in repo.yml and looks for its local manifest', async () => {
  const { repoRoot } = await readRepoContext(import.meta.url)
  const repo = await Bun.file(join(repoRoot, 'repo.yml')).text()
  const manifest = 'packages/catalogue/dist/index.json'
  await using project = await createProject({
    files: {
      ...files,
      'repo.yml': repo,
      'packages/catalogue/package.json': '{"name":"@maratus/manifest"}',
    },
  })

  const result = await project.run(...args)

  expect(result.exitCode).not.toBe(0)
  expect(result.stderr.replaceAll('\\', '/')).toContain(manifest)
  expect(result.stderr).toContain('just build')
  expect(await project.records('package-manager')).toEqual([])
})

const { manifest: _, ...otherArtifacts } = localArtifacts

test.concurrent.each(Object.values(otherArtifacts))(
  'PRD-031 names a missing local build output %s and leaves the repository alone',
  async (missing) => {
    const { [missing]: _, ...unbuilt } = files
    await using project = await createProject({ files: unbuilt })
    await linkCodemods(project.root)
    const before = await project.snapshot()

    const result = await project.run(...args)

    expect(result.exitCode).not.toBe(0)
    expect(result.stderr.replaceAll('\\', '/')).toContain(missing)
    expect(result.stderr).toContain('just build')
    expect(await project.snapshot()).toEqual(before)
    expect(await project.records('package-manager')).toEqual([])
  },
)
