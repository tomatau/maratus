// surface: rewriteRelativeImports
import { expect, it } from 'bun:test'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { runCodemod } from '@maratus/codemod-runner'
import { readRepoContext } from '@maratus/utils'
import packageManifest from '../package.json'
import { rewriteRelativeImports } from './index'

const { repoConfig, repoRoot } = await readRepoContext(import.meta.url)
const CONTRACT_DIR = join(
  repoRoot,
  repoConfig.workspaces.contracts.path,
  'codemods/rewrite-relative-imports',
)

it.each(readdirSync(CONTRACT_DIR).sort())(
  'PRD-001 returns the agreed reply for %s',
  async (name) => {
    const caseDir = join(CONTRACT_DIR, name)
    const { codemodPackageName, codemodExportName, files, options } =
      await Bun.file(join(caseDir, 'request.json')).json()
    expect(codemodPackageName).toBe(packageManifest.name)
    expect(codemodExportName).toBe(rewriteRelativeImports.name)
    const reply = await Bun.file(join(caseDir, 'reply.json')).json()

    const rewritten = await runCodemod(rewriteRelativeImports, files, options)

    expect({ files: rewritten }).toEqual(reply)
  },
)
