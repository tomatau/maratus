// surface: rewriteInternalPackageImports

import type { RewriteInternalPackageImportsOptions } from './index'
import type { CodemodFile } from '@maratus/codemod-runner'
import { expect, it } from 'bun:test'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { runCodemod } from '@maratus/codemod-runner'
import packageManifest from '../package.json'
import { rewriteInternalPackageImports } from './index'

const CONTRACT_DIR = join(
  import.meta.dir,
  '../../../cli/tests/fixtures/codemod-contract/rewrite-internal-imports',
)

async function readCase(name: string) {
  const caseDir = join(CONTRACT_DIR, name)
  const {
    codemodPackageName,
    codemodExportName,
    files,
    options,
  }: {
    codemodPackageName: string
    codemodExportName: string
    files: CodemodFile[]
    options: RewriteInternalPackageImportsOptions
  } = await Bun.file(join(caseDir, 'request.json')).json()
  const reply = await Bun.file(join(caseDir, 'reply.json')).json()
  const packages = options.packages.map((target) => ({
    ...target,
    sourceDir: join(caseDir, 'project', target.sourceDir),
  }))
  return { codemodPackageName, codemodExportName, files, packages, reply }
}

it.each(readdirSync(CONTRACT_DIR).sort())(
  'PRD-001 returns the agreed reply for %s',
  async (name) => {
    const { codemodPackageName, codemodExportName, files, packages, reply } =
      await readCase(name)
    expect(codemodPackageName).toBe(packageManifest.name)
    expect(codemodExportName).toBe(rewriteInternalPackageImports.name)

    const rewritten = await runCodemod(rewriteInternalPackageImports, files, {
      packages,
    })

    expect({ files: rewritten }).toEqual(reply)
  },
)
