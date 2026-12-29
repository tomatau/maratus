import type { FakePackage } from '../fakes/package-manager'

const codemods = {
  'rewrite-internal-imports': 'rewriteInternalPackageImports',
  'rewrite-relative-imports': 'rewriteRelativeImports',
}

// Every published component ships one.
const meta = JSON.stringify({ themeTokens: [], componentTokens: [] })

/**
 * A registry that holds these components and libs, keyed by short name, plus
 * the manifest, codemods, and codemod runner that any `add` needs.
 */
export function registryOf({
  components,
  libs = {},
}: {
  components: Record<string, FakePackage>
  libs?: Record<string, FakePackage>
}): Record<string, FakePackage> {
  const manifest = {
    version: 1,
    components: Object.fromEntries(
      Object.entries(components).map(([name, { version }]) => [
        name,
        { name, package: `@maratus-registry/${name}`, version },
      ]),
    ),
    codemods: Object.fromEntries(
      Object.entries(codemods).map(([name, exportName]) => [
        name,
        {
          category: name,
          exportName,
          package: `@maratus-codemod/${name}`,
          version: '1.0.0',
        },
      ]),
    ),
  }

  return Object.fromEntries([
    [
      '@maratus/manifest',
      {
        version: '1.0.0',
        files: { 'dist/index.json': JSON.stringify(manifest) },
      },
    ],
    [
      '@maratus/codemod-runner',
      { version: '1.0.0', bin: ['maratus-codemod-runner'] },
    ],
    ...Object.keys(codemods).map((name) => [
      `@maratus-codemod/${name}`,
      {
        version: '1.0.0',
        dependencies: { '@maratus/codemod-runner': '1.0.0' },
      },
    ]),
    ...Object.entries(components).map(([name, component]) => [
      `@maratus-registry/${name}`,
      { ...component, files: { 'meta.json': meta, ...component.files } },
    ]),
    ...Object.entries(libs).map(([name, lib]) => [`@maratus-lib/${name}`, lib]),
  ])
}
