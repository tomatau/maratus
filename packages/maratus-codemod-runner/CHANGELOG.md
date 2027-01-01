# @maratus/codemod-runner

## 0.1.2

### Patch Changes

- 321f005: Internal imports now rewrite in full or fail. Missing exports, including default exports, and namespace or side-effect imports without a barrel report the import and its file. The runner prints that message on stderr without a stack trace.

  Use `rewriteInternalPackageImports` to rewrite imports from package folders. The unused `rewriteInternalImports` and `resolveInternalImportTargets` exports have been removed.

## 0.1.1

### Patch Changes

- 19eb5ee: Synchronises versions of @maratus/cli and deps

## 0.1.0

### Minor Changes

- 479324d: Publish the initial public Maratus packages, including the CLI, platform binaries, codemod runner, codemods, runtime libraries, and the first registry components: separator, button, focus-modality.
