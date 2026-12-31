// surface: rewriteInternalPackageImports

import type { RewriteInternalPackageImportsOptions } from './index'
import { afterAll, beforeAll, describe, expect, it } from 'bun:test'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { runCodemod } from '@maratus/codemod-runner'
import { readRepoContext } from '@maratus/utils'
import { rewriteInternalPackageImports } from './index'

const SOURCE_FILE = 'src/components/menu/use-menu.ts'
const PACKAGE_NAME = '@maratus-lib/focus-ring'
const DESTINATION_DIR = 'src/lib/focus-ring'
const { repoConfig, repoRoot } = await readRepoContext(import.meta.url)
const FOCUS_RING_SOURCE = join(
  repoRoot,
  repoConfig.workspaces.contracts.path,
  'codemods/rewrite-internal-imports/lib-without-barrel/project/packages/focus-ring/src',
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
          packageName: 'focus-ring',
          sourceDir: FOCUS_RING_SOURCE,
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
    `import { useFocusRing } from '${PACKAGE_NAME}'\n`,
    { fileNames: { components: 'match-export', hooks: 'kebab-case' } },
  )

  expect(result.sourceText).toBe(
    "import { useFocusRing } from '../../lib/focus-ring/use-focus-ring'\n",
  )
})

describe('a package that exports a default', () => {
  let sourceDir: string

  beforeAll(async () => {
    sourceDir = await mkdtemp(join(tmpdir(), 'maratus-default-export-'))
    await Promise.all([
      writeFile(
        join(sourceDir, 'index.ts'),
        "export { default } from './createRing'\nexport { useFocusRing, isVisible } from './useFocusRing'\nexport const indexOnly = true\n",
      ),
      writeFile(
        join(sourceDir, 'createRing.ts'),
        'export default function createRing() {}\n',
      ),
      writeFile(
        join(sourceDir, 'useFocusRing.ts'),
        'export const useFocusRing = () => true\nexport const isVisible = true\n',
      ),
    ])
  })

  afterAll(async () => {
    if (sourceDir) await rm(sourceDir, { force: true, recursive: true })
  })

  const sourceText = `import createRing, { useFocusRing as useRing, isVisible } from '${PACKAGE_NAME}'\n`
  it.each([
    {
      scenario: 'to their defining files',
      barrel: false,
      expected:
        "import createRing from '../../lib/focus-ring/create-ring'\n" +
        "import { useFocusRing as useRing, isVisible } from '../../lib/focus-ring/use-focus-ring'\n",
    },
    {
      scenario: 'to the barrel',
      barrel: true,
      expected: sourceText.replace(PACKAGE_NAME, '../../lib/focus-ring'),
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
    `import * as ring from '${PACKAGE_NAME}'\nimport '${PACKAGE_NAME}'\n`,
    { barrel: true },
  )

  expect(result.sourceText).toBe(
    "import * as ring from '../../lib/focus-ring'\nimport '../../lib/focus-ring'\n",
  )
})

it('PRD-001 leaves re-exports and imports of unlisted packages unchanged', async () => {
  const sourceText = `export { useFocusRing } from '${PACKAGE_NAME}'\nimport { useEffect } from 'react'\n`

  const [result] = await rewriteImports(sourceText)

  expect(result.sourceText).toBe(sourceText)
})

it.each([
  {
    scenario: 'mixed named imports',
    clause: '{ useFocusRing, Missing as Other }',
    name: 'Missing',
  },
  {
    scenario: 'missing default with a valid named import',
    clause: 'Ring, { useFocusRing }',
    name: 'default',
  },
  { scenario: 'default-only import', clause: 'Ring', name: 'default' },
  {
    scenario: 'default-only import with a barrel',
    clause: 'Ring',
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
    clause: '{ useFocusRing }',
    name: 'useFocusRing',
    sourceDir: dirname(FOCUS_RING_SOURCE),
  },
])(
  'PRD-002 rejects an unresolved export: $scenario',
  async ({ clause, name, barrel = false, sourceDir = FOCUS_RING_SOURCE }) => {
    const sourceText = `import ${clause} from '${PACKAGE_NAME}'\n`

    const result = rewriteImports(sourceText, { barrel, sourceDir })

    await expect(result).rejects.toThrow(
      `Cannot resolve import '${name}' from '${PACKAGE_NAME}' in '${SOURCE_FILE}': no matching installed export from '${sourceDir}'`,
    )
  },
)

it.each([
  {
    sourceText: `import * as ring from '${PACKAGE_NAME}'\n`,
    name: '* as ring',
  },
  { sourceText: `import '${PACKAGE_NAME}'\n`, name: '(side-effect)' },
])(
  'PRD-002 rejects $name when there is no barrel',
  async ({ sourceText, name }) => {
    const result = rewriteImports(sourceText)

    await expect(result).rejects.toThrow(
      `Cannot resolve import '${name}' from '${PACKAGE_NAME}' in '${SOURCE_FILE}': '${FOCUS_RING_SOURCE}' has no installed barrel`,
    )
  },
)
