import type {
  InternalPackage,
  RewriteInternalPackageImportsOptions,
} from './options'
import type { Codemod } from '@maratus/codemod-runner'
import type { ImportDeclaration } from 'ts-morph'
import { dirname, relative, sep } from 'node:path'
import { internalLibPackageName } from '@maratus/codemod-runner'
import { readPackageExports } from './package-exports'

type PackageTarget = ReturnType<typeof readPackageExports> &
  Pick<InternalPackage, 'sourceDir'>

export const rewriteInternalPackageImports: Codemod<
  RewriteInternalPackageImportsOptions
> = ({ files, options, project }) => {
  const targets = new Map(
    options.packages.map((pkg) => [
      pkg.importPackageName ?? internalLibPackageName(pkg.packageName),
      { sourceDir: pkg.sourceDir, ...readPackageExports(pkg) },
    ]),
  )

  return files.map(({ path }) => {
    const source = project.getSourceFileOrThrow(path)
    for (const declaration of source.getImportDeclarations()) {
      const target = targets.get(declaration.getModuleSpecifierValue())
      if (target) rewriteImport(declaration, target, path)
    }
    return { path, sourceText: source.getFullText() }
  })
}

function rewriteImport(
  declaration: ImportDeclaration,
  target: PackageTarget,
  filePath: string,
) {
  const packageName = declaration.getModuleSpecifierValue()
  const error = (importName: string, reason: string) =>
    new Error(
      `Cannot resolve import '${importName}' from '${packageName}' in '${filePath}': ${reason}`,
    )
  const pathForExport = (name: string) => {
    const destination = target.exports.get(name)
    if (destination === undefined) {
      throw error(
        name,
        `no matching installed export from '${target.sourceDir}'`,
      )
    }
    return moduleSpecifier(filePath, destination)
  }

  const defaultImport = declaration.getDefaultImport()?.getText()
  const defaultPath = defaultImport ? pathForExport('default') : undefined
  const namedByPath = new Map<string, string[]>()
  for (const named of declaration.getNamedImports()) {
    const path = pathForExport(named.getName())
    const imports = namedByPath.get(path) ?? []
    imports.push(named.getText())
    namedByPath.set(path, imports)
  }

  if (target.barrelPath !== undefined) {
    declaration.setModuleSpecifier(moduleSpecifier(filePath, target.barrelPath))
    return
  }

  const namespaceImport = declaration.getNamespaceImport()
  if (namespaceImport || (!defaultImport && namedByPath.size === 0)) {
    throw error(
      namespaceImport ? `* as ${namespaceImport.getText()}` : '(side-effect)',
      `'${target.sourceDir}' has no installed barrel`,
    )
  }

  const keyword = declaration.isTypeOnly() ? 'import type' : 'import'
  const imports: string[] = []
  if (defaultPath)
    imports.push(`${keyword} ${defaultImport} from '${defaultPath}'`)
  for (const [path, bindings] of namedByPath) {
    imports.push(`${keyword} { ${bindings.join(', ')} } from '${path}'`)
  }
  declaration.replaceWithText(imports.join('\n'))
}

function moduleSpecifier(filePath: string, destination: string) {
  const path = relative(dirname(filePath), destination).split(sep).join('/')
  return path.startsWith('.') ? path : `./${path}`
}
