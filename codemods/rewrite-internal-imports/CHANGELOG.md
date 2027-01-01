# @maratus-codemod/rewrite-internal-imports

## 0.2.0

### Minor Changes

- 321f005: Internal imports now rewrite in full or fail. Missing exports, including default exports, and namespace or side-effect imports without a barrel report the import and its file. The runner prints that message on stderr without a stack trace.

  Use `rewriteInternalPackageImports` to rewrite imports from package folders. The unused `rewriteInternalImports` and `resolveInternalImportTargets` exports have been removed.

### Patch Changes

- Updated dependencies [321f005]
  - @maratus/codemod-runner@0.1.2

## 0.1.6

### Patch Changes

- d2270bb: `maratus add` now rewrites imports of `@maratus-lib/*` to the copied lib files when `layout.barrel` is `false`, which is the default. The rewritten paths follow the configured file names, and type-only imports stay type-only.

## 0.1.5

### Patch Changes

- 75b7343: Fix codemods dependency on codemod-runner

## 0.1.4

### Patch Changes

- aa7d53d: Fixes broken cli lib dependency install after scope rename to @maratus-lib/

## 0.1.3

### Patch Changes

- 9c78941: Manifest builds include codemods leveraging meta.json

## 0.1.2

### Patch Changes

- Updated dependencies [19eb5ee]
  - @maratus/codemod-runner@0.1.1

## 0.1.1

### Patch Changes

- bd56713: Adds missing registry components artifacts. Moves lib packages to @maratus-lib scope. Hides tests and other files from publish

## 0.1.0

### Minor Changes

- 479324d: Publish the initial public Maratus packages, including the CLI, platform binaries, codemod runner, codemods, runtime libraries, and the first registry components: separator, button, focus-modality.

### Patch Changes

- Updated dependencies [479324d]
  - @maratus/codemod-runner@0.1.0
