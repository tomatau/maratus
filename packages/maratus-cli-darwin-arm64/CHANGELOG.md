# @maratus/cli-darwin-arm64

## 0.2.11

### Patch Changes

- 4ad3cf8: `maratus add` now works in pnpm projects. It finds the codemod runner and lib packages where pnpm installs them.

## 0.2.10

### Patch Changes

- d2270bb: `maratus add` now rewrites imports of `@maratus-lib/*` to the copied lib files when `layout.barrel` is `false`, which is the default. The rewritten paths follow the configured file names, and type-only imports stay type-only.

## 0.2.9

### Patch Changes

- a62c179: `maratus add` now installs the latest component versions every time, instead of reusing a manifest left by an earlier run. It also no longer fails on every second run in npm projects.

## 0.2.8

### Patch Changes

- d1594a3: Adds --yes flag to cli init command

## 0.2.7

### Patch Changes

- 69bbf5b: CLI add command cleans up lockfiles and package.json

## 0.2.6

### Patch Changes

- c572cb5: Fixes CLI hardcoded bun command for codemod runs

## 0.2.5

### Patch Changes

- a3a164e: Prevents CLI from wiping ephemeral installs on subsequent installs

## 0.2.4

### Patch Changes

- e7c0708: Fix broken workspace dep for manifest and improve cli logging

## 0.2.3

### Patch Changes

- 3619547: CLI add command supports --debug flag

## 0.2.2

### Patch Changes

- cf0aaf2: CLI ensures manifest is downloaded during add command

## 0.2.1

### Patch Changes

- aa7d53d: Fixes broken cli lib dependency install after scope rename to @maratus-lib/

## 0.2.0

### Minor Changes

- 9a5f845: Introduces @maratus/manifest and local repo mode in CLI

## 0.1.0

### Minor Changes

- 479324d: Publish the initial public Maratus packages, including the CLI, platform binaries, codemod runner, codemods, runtime libraries, and the first registry components: separator, button, focus-modality.
