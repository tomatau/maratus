// surface: rewriteInternalPackageImports

import type { RewriteInternalPackageImportsOptions } from './index'
import { afterAll, beforeAll, describe, expect, it } from 'bun:test'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { runCodemod } from '@maratus/codemod-runner'
import { readRepoContext } from '@maratus/utils'
import { rewriteInternalPackageImports } from './index'

const SOURCE_FILE = 'src/components/stub-component/use-stub.ts'
const PACKAGE_NAME = '@maratus-lib/stub-lib'
const DESTINATION_DIR = 'src/lib/stub-lib'
// From `SOURCE_FILE` to `DESTINATION_DIR`, both in an imaginary project.
const INSTALLED_STUB = '../../lib/stub-lib'
const { repoConfig, repoRoot } = await readRepoContext(import.meta.url)
const STUB_LIB_SOURCE = join(
  repoRoot,
  repoConfig.workspaces.contracts.path,
  'codemods/rewrite-internal-imports/lib-without-barrel/project/packages/stub-lib/src',
)

function rewriteImports(
  sourceText: string,
  target: Partial<
    RewriteInternalPackageImportsOptions['packages'][number]
  > = {},
) {
  return runCodemod(
    rewriteInternalPackageImports,
    [{ path: SOURCE_FILE, sourceText }],
    {
      packages: [
        {
          packageName: 'stub-lib',
          sourceDir: STUB_LIB_SOURCE,
          destinationDir: DESTINATION_DIR,
          barrel: false,
          fileNames: { lib: 'kebab-case' },
          ...target,
        },
      ],
    },
  )
}

it('PRD-001 rewrites hook exports with the hook file name kind', async () => {
  const [result] = await rewriteImports(
    `import { useStubLib } from '${PACKAGE_NAME}'\n`,
    { fileNames: { components: 'match-export', hooks: 'kebab-case' } },
  )

  expect(result.sourceText).toBe(
    `import { useStubLib } from '${INSTALLED_STUB}/use-stub-lib'\n`,
  )
})

describe('a package that exports a default', () => {
  let sourceDir: string

  beforeAll(async () => {
    sourceDir = await mkdtemp(join(tmpdir(), 'maratus-default-export-'))
    await Promise.all([
      writeFile(
        join(sourceDir, 'index.ts'),
        "export { default } from './createStub'\nexport { useStubLib, isVisible } from './useStubLib'\nexport const indexOnly = true\n",
      ),
      writeFile(
        join(sourceDir, 'createStub.ts'),
        'export default function createStub() {}\n',
      ),
      writeFile(
        join(sourceDir, 'useStubLib.ts'),
        'export const useStubLib = () => true\nexport const isVisible = true\n',
      ),
    ])
  })

  afterAll(async () => {
    if (sourceDir) await rm(sourceDir, { force: true, recursive: true })
  })

  const sourceText = `import createStub, { useStubLib as useStub, isVisible } from '${PACKAGE_NAME}'\n`
  it.each([
    {
      scenario: 'to their defining files',
      barrel: false,
      expected:
        `import createStub from '${INSTALLED_STUB}/create-stub'\n` +
        `import { useStubLib as useStub, isVisible } from '${INSTALLED_STUB}/use-stub-lib'\n`,
    },
    {
      scenario: 'to the barrel',
      barrel: true,
      expected: sourceText.replace(PACKAGE_NAME, INSTALLED_STUB),
    },
  ])(
    'PRD-001 rewrites the default and named bindings $scenario',
    async ({ barrel, expected }) => {
      const [result] = await rewriteImports(sourceText, { sourceDir, barrel })

      expect(result.sourceText).toBe(expected)
    },
  )

  it('PRD-002 rejects a binding defined in an index that will not be installed', async () => {
    const sourceText = `import { indexOnly } from '${PACKAGE_NAME}'\n`

    const result = rewriteImports(sourceText, { sourceDir })

    await expect(result).rejects.toThrow(
      `Cannot resolve import 'indexOnly' from '${PACKAGE_NAME}' in '${SOURCE_FILE}': no matching installed export from '${sourceDir}'`,
    )
  })
})

it('PRD-001 rewrites namespace and side-effect imports to the barrel', async () => {
  const [result] = await rewriteImports(
    `import * as stub from '${PACKAGE_NAME}'\nimport '${PACKAGE_NAME}'\n`,
    { barrel: true },
  )

  expect(result.sourceText).toBe(
    `import * as stub from '${INSTALLED_STUB}'\nimport '${INSTALLED_STUB}'\n`,
  )
})

it('PRD-001 leaves re-exports and imports of unlisted packages unchanged', async () => {
  const sourceText = `export { useStubLib } from '${PACKAGE_NAME}'\nimport { useEffect } from 'react'\n`

  const [result] = await rewriteImports(sourceText)

  expect(result.sourceText).toBe(sourceText)
})

it.each([
  {
    scenario: 'mixed named imports',
    clause: '{ useStubLib, Missing as Other }',
    name: 'Missing',
  },
  {
    scenario: 'missing default with a valid named import',
    clause: 'Stub, { useStubLib }',
    name: 'default',
  },
  { scenario: 'default-only import', clause: 'Stub', name: 'default' },
  {
    scenario: 'default-only import with a barrel',
    clause: 'Stub',
    name: 'default',
    barrel: true,
  },
  {
    scenario: 'missing named export with a barrel',
    clause: '{ Missing }',
    name: 'Missing',
    barrel: true,
  },
  {
    scenario: 'package without an index',
    clause: '{ useStubLib }',
    name: 'useStubLib',
    sourceDir: dirname(STUB_LIB_SOURCE),
  },
])(
  'PRD-002 rejects an unresolved export: $scenario',
  async ({ clause, name, barrel = false, sourceDir = STUB_LIB_SOURCE }) => {
    const sourceText = `import ${clause} from '${PACKAGE_NAME}'\n`

    const result = rewriteImports(sourceText, { barrel, sourceDir })

    await expect(result).rejects.toThrow(
      `Cannot resolve import '${name}' from '${PACKAGE_NAME}' in '${SOURCE_FILE}': no matching installed export from '${sourceDir}'`,
    )
  },
)

it.each([
  {
    sourceText: `import * as stub from '${PACKAGE_NAME}'\n`,
    name: '* as stub',
  },
  { sourceText: `import '${PACKAGE_NAME}'\n`, name: '(side-effect)' },
])(
  'PRD-002 rejects $name when there is no barrel',
  async ({ sourceText, name }) => {
    const result = rewriteImports(sourceText)

    await expect(result).rejects.toThrow(
      `Cannot resolve import '${name}' from '${PACKAGE_NAME}' in '${SOURCE_FILE}': '${STUB_LIB_SOURCE}' has no installed barrel`,
    )
  },
)
