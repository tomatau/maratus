import { mkdir, symlink } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { registryOf } from '../harness/registry'

const component = 'built/ui/button-source'
const lib = 'helpers/props-source'
const manifest = 'infrastructure/catalogue'
const runner = 'infrastructure/runner'
const modDir = 'transforms'
const codemods = {
  '@maratus-codemod/rewrite-relative-imports': `${modDir}/local-files`,
  '@maratus-codemod/rewrite-internal-imports': `${modDir}/local-imports`,
}

const source = `import 'clsx'
import './helper'
import '@maratus-lib/props'
export const Button = 1
`
const registry = registryOf({ components: { button: { version: '1.2.3' } } })

export const localArtifacts = {
  manifest: `${manifest}/dist/index.json`,
  runner: `${runner}/dist/cli.mjs`,
  codemod: `${modDir}/local-imports/dist/index.mjs`,
  meta: `${component}/meta.json`,
}

function packageJson(name: string, dependencies: Record<string, string> = {}) {
  return JSON.stringify({ name, version: '1.2.3', dependencies })
}

export async function linkCodemods(root: string) {
  for (const [name, folder] of Object.entries(codemods)) {
    const link = join(root, 'node_modules', name)
    await mkdir(dirname(link), { recursive: true })
    await symlink(join(root, folder), link, 'junction')
  }
}

const codemodPackages = Object.fromEntries(
  Object.entries(codemods).map(([name, folder]) => [
    `${folder}/package.json`,
    JSON.stringify({ name, exports: './dist/index.mjs' }),
  ]),
)

export const localWorkspaces = {
  'repo.yml': `workspaces:
  packages:
    path: infrastructure
  registry:
    path: built/ui # Generated component packages
    scope: '@maratus-registry/'
  lib:
    path: helpers
  codemods:
    path: ${modDir}
`,
  [`${component}/package.json`]: packageJson('@maratus-registry/button', {
    clsx: '^2.1.1',
    '@maratus-lib/props': '1.2.3',
  }),
  [localArtifacts.meta]: JSON.stringify({ themeTokens: ['--button-bg'] }),
  [`${component}/css-files/Button.tsx`]: source,
  [`${component}/css-files/helper.ts`]: 'export {}\n',
  [`${lib}/package.json`]: packageJson('@maratus-lib/props'),
  [`${lib}/src/props.ts`]: 'export const props = 1\n',
  [`${manifest}/package.json`]: packageJson('@maratus/manifest'),
  [localArtifacts.manifest]:
    registry['@maratus/manifest']!.files!['dist/index.json']!,
  [`${runner}/package.json`]: packageJson('@maratus/codemod-runner'),
  ...codemodPackages,
  [localArtifacts.runner]: `
import { readFile } from 'node:fs/promises'
const request = JSON.parse(await readFile(process.argv[2], 'utf8'))
if (!request.codemodPackageName.startsWith('@maratus-codemod/')) {
  throw new Error('expected a codemod package name')
}
const codemod = await import(request.codemodPackageName)
const files = await codemod[request.codemodExportName](request)
process.stdout.write(JSON.stringify({ files }))
`,
  [`${modDir}/local-files/dist/index.mjs`]: `
export function rewriteRelativeImports({ files }) {
  return files.map(({ path, sourceText }) => ({
    path,
    sourceText: sourceText.replace("'./helper'", "'./helper.ts'"),
  }))
}
`,
  [localArtifacts.codemod]: `
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

export async function rewriteInternalPackageImports({ files, options }) {
  const [lib] = options.packages
  await readFile(join(lib.sourceDir, 'props.ts'))
  return files.map(({ path, sourceText }) => ({
    path,
    sourceText: sourceText.replace("'@maratus-lib/props'", "'../../lib/props/props'"),
  }))
}
`,
}
