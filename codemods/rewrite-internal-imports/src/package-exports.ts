import type { FileNamesConfig, InternalPackage } from './options'
import { existsSync } from 'node:fs'
import { basename, isAbsolute, join, relative, sep } from 'node:path'
import { rewriteSourcePath, trimExtension } from '@maratus/codemod-runner'
import { Project, ts } from 'ts-morph'

export function readPackageExports(pkg: InternalPackage) {
  const exports = new Map<string, string>()
  const indexPath = ['index.ts', 'index.tsx']
    .map((name) => join(pkg.sourceDir, name))
    .find(existsSync)
  if (!indexPath) return { exports }

  const project = new Project({ compilerOptions: { jsx: ts.JsxEmit.Preserve } })
  const index = project.addSourceFileAtPath(indexPath)
  for (const [name, [declaration]] of index.getExportedDeclarations()) {
    if (!declaration) continue
    if (pkg.barrel) {
      exports.set(name, pkg.destinationDir)
      continue
    }

    const source = declaration.getSourceFile()
    const sourcePath = relative(pkg.sourceDir, source.getFilePath())
    // A direct import must point to a copied file that exports the binding.
    if (
      sourcePath === '..' ||
      sourcePath.startsWith(`..${sep}`) ||
      isAbsolute(sourcePath) ||
      /^index\.tsx?$/.test(basename(sourcePath)) ||
      !source.getExportedDeclarations().get(name)?.includes(declaration)
    ) {
      continue
    }

    const rewrittenPath = rewriteSourcePath(
      sourcePath,
      fileNameKind(pkg.fileNames, name),
    )
    exports.set(name, join(pkg.destinationDir, trimExtension(rewrittenPath)))
  }

  return { exports, barrelPath: pkg.barrel ? pkg.destinationDir : undefined }
}

function fileNameKind(fileNames: FileNamesConfig, exportName: string) {
  if (fileNames.hooks && /^use[A-Z0-9_]\w*$/.test(exportName)) {
    return fileNames.hooks
  }

  return fileNames.components ?? fileNames.lib ?? 'kebab-case'
}
