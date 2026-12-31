// surface: maratus-codemod-runner
import { afterAll, beforeAll, expect, it } from 'bun:test'
import { copyFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readRepoContext } from '@maratus/utils'

const { repoConfig, repoRoot } = await readRepoContext(import.meta.url)
const CASE_DIR = join(
  repoRoot,
  repoConfig.workspaces.contracts.path,
  'codemods/rewrite-internal-imports/component-barrel',
)
const CODEMOD_DIR = join(
  repoRoot,
  repoConfig.workspaces.codemods.path,
  'rewrite-internal-imports',
)

let buildDir: string

beforeAll(async () => {
  buildDir = await mkdtemp(join(tmpdir(), 'maratus-runner-contract-'))
  const installedCodemod = join(
    buildDir,
    'node_modules/@maratus-codemod/rewrite-internal-imports',
  )

  await Promise.all([
    Bun.build({
      entrypoints: [join(import.meta.dir, 'cli.ts')],
      outdir: buildDir,
      target: 'node',
      naming: 'cli.mjs',
    }),
    Bun.build({
      entrypoints: [join(CODEMOD_DIR, 'src/index.ts')],
      outdir: join(installedCodemod, 'dist'),
      target: 'node',
      naming: 'index.mjs',
    }),
  ])
  await copyFile(
    join(CODEMOD_DIR, 'package.json'),
    join(installedCodemod, 'package.json'),
  )
})

afterAll(async () => {
  if (buildDir) await rm(buildDir, { recursive: true, force: true })
})

function runRunner(requestPath: string) {
  return Bun.spawnSync(['node', join(buildDir, 'cli.mjs'), requestPath], {
    cwd: join(CASE_DIR, 'project'),
    stdout: 'pipe',
    stderr: 'pipe',
  })
}

it('PRD-001 writes the agreed JSON reply for a request file', async () => {
  const reply = await Bun.file(join(CASE_DIR, 'reply.json')).json()

  const result = runRunner(join(CASE_DIR, 'request.json'))

  expect(result.exitCode).toBe(0)
  expect(result.stderr.toString()).toBe('')
  expect(JSON.parse(result.stdout.toString())).toEqual(reply)
})

it('PRD-002 reports a failed import on stderr without a stack trace', async () => {
  const request = await Bun.file(join(CASE_DIR, 'request.json')).json()
  const [{ path }] = request.files
  const { importPackageName: packageName, sourceDir } =
    request.options.packages[0]
  request.files[0].sourceText = `import { MissingItem } from '${packageName}'\n`
  const requestPath = join(buildDir, 'missing-item.json')
  await Bun.write(requestPath, JSON.stringify(request))

  const result = runRunner(requestPath)

  expect(result.exitCode).not.toBe(0)
  expect(result.stdout.toString()).toBe('')
  expect(result.stderr.toString()).toBe(
    `Cannot resolve import 'MissingItem' from '${packageName}' in '${path}': no matching installed export from '${sourceDir}'\n`,
  )
})
