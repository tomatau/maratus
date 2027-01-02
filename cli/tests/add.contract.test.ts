// surface: maratus-add
import type { FakePackage } from './fakes/package-manager'
import { expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import { readRepoContext } from '@maratus/utils'
import { createProject } from './harness/project'
import { registryOf } from './harness/registry'

type SourceFile = { path: string; sourceText: string }

type Request = {
  codemodPackageName: string
  files: SourceFile[]
  options: {
    packages?: Array<{
      packageName: string
      importPackageName?: string
      sourceDir: string
      barrel: boolean
      fileNames: Record<string, string>
    }>
    files?: Array<{
      path: string
      fileNameKind: string
      rewrittenPath: string
    }>
  }
}

const { repoConfig, repoRoot } = await readRepoContext(import.meta.url)
const contract = join(
  repoRoot,
  repoConfig.workspaces.contracts.path,
  'codemods',
)
const cases = [...new Bun.Glob('*/*/request.json').scanSync(contract)]
  .map((path) => dirname(path))
  .sort()

test.concurrent.each(cases)(
  'PRD-004 PRD-005 sends the %s contract request and writes its reply',
  async (name) => {
    const folder = join(contract, name)
    const read = async (file: string) =>
      JSON.parse(await readFile(join(folder, file), 'utf8'))
    const request: Request = await read('request.json')
    const reply: { files: SourceFile[] } = await read('reply.json')
    const [dependency] = request.options.packages ?? []

    // It holds the request's files, and needs the package they import.
    const stub: FakePackage = {
      version: '1.0.0',
      files: Object.fromEntries(
        request.files.map(({ path, sourceText }) => [
          `css-files/${basename(path)}`,
          sourceText,
        ]),
      ),
    }
    const components: Record<string, FakePackage> = { 'stub-component': stub }
    const libs: Record<string, FakePackage> = {}
    if (dependency) {
      const isComponent = !!dependency.importPackageName
      const source = join(folder, 'project', dependency.sourceDir)
      const styleFolder = basename(dependency.sourceDir)
      const files = await Promise.all(
        [...new Bun.Glob('**/*').scanSync(source)].map(async (path) => [
          `${styleFolder}/${path}`,
          await readFile(join(source, path), 'utf8'),
        ]),
      )
      const scope = isComponent ? '@maratus-registry' : '@maratus-lib'
      stub.dependencies = { [`${scope}/${dependency.packageName}`]: '1.0.0' }
      const group = isComponent ? components : libs
      group[dependency.packageName] = {
        version: '1.0.0',
        files: Object.fromEntries(files),
      }
      // The CLI names the folder the package was installed in.
      dependency.sourceDir = `node_modules/${scope}/${dependency.packageName}/${styleFolder}`
    }

    await using project = await createProject({
      files: {
        'maratus.json': JSON.stringify({
          srcDir: 'src',
          componentsDir: 'components',
          packageManager: 'npm',
          layout: { kind: 'nested', barrel: dependency?.barrel ?? false },
          filenames: dependency?.fileNames ?? {
            components: request.options.files![0]!.fileNameKind,
          },
        }),
      },
      packageManager: {
        registry: registryOf({ components, libs }),
        codemodExchange: { request, reply },
      },
    })

    expect(await project.run('add', 'stub-component')).toMatchObject({
      exitCode: 0,
    })

    const runs = await project.records('codemod-runner')
    expect(runs.map((run) => run.request)).toContainEqual(request)
    const written = await project.readTree('src/components/stub-component')
    for (const { path, sourceText } of reply.files) {
      const renamed = request.options.files?.find((file) => file.path === path)
      const destination = renamed
        ? `src/components/stub-component/${renamed.rewrittenPath}`
        : path
      expect(written[destination]).toBe(sourceText)
    }
  },
)
