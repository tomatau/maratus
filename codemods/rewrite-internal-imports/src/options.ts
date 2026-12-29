type FileNameKind = 'match-export' | 'kebab-case'

export type FileNamesConfig = {
  lib?: FileNameKind
  hooks?: FileNameKind
  components?: FileNameKind
}

export type InternalPackage = {
  packageName: string
  importPackageName?: string
  sourceDir: string
  destinationDir: string
  barrel: boolean
  fileNames: FileNamesConfig
}

export type RewriteInternalPackageImportsOptions = {
  packages: InternalPackage[]
}
