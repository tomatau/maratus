# @maratus/cli

## 0.5.0

### Minor Changes

- 002515b: The config now names the package manager, so `add` no longer falls back to npm in an app inside a workspace.

  - `init` asks for it, and starts on the one whose lockfile is in the folder, or the one that started the command. `--package-manager` sets it without asking.
  - `add` reads `packageManager` from the config, and stops when it is missing. Add it to an existing config: `bun`, `deno`, `npm`, `pnpm`, or `yarn`.

## 0.4.0

### Minor Changes

- 7f8a39c: The CLI is rewritten in Rust.

  - `add` works in a temporary folder, so Maratus's own packages never appear in your `package.json` or lockfile.
  - `add` declares the npm packages that the added files import, installs the missing ones, and lists them.
  - A failed or interrupted `add` leaves your project's files as they were.
  - `add` keeps the files you changed. Where one would be lost, it stops and lists it, and `--overwrite` replaces it.
  - `add` no longer takes `--style`. It uses the style in your config.
  - `formatCommand` runs without a shell.
  - `init` takes a flag for each option. It no longer replaces an existing config unless you give `--overwrite`.
  - Intel Macs are no longer supported. The CLI runs on macOS with Apple silicon, Linux x64, and Windows x64.

## 0.3.11

### Patch Changes

- 4ad3cf8: `maratus add` now works in pnpm projects. It finds the codemod runner and lib packages where pnpm installs them.

## 0.3.10

### Patch Changes

- d2270bb: `maratus add` now rewrites imports of `@maratus-lib/*` to the copied lib files when `layout.barrel` is `false`, which is the default. The rewritten paths follow the configured file names, and type-only imports stay type-only.

## 0.3.9

### Patch Changes

- a62c179: `maratus add` now installs the latest component versions every time, instead of reusing a manifest left by an earlier run. It also no longer fails on every second run in npm projects.

## 0.3.8

### Patch Changes

- d1594a3: Adds --yes flag to cli init command

## 0.3.7

### Patch Changes

- 69bbf5b: CLI add command cleans up lockfiles and package.json

## 0.3.6

### Patch Changes

- c572cb5: Fixes CLI hardcoded bun command for codemod runs

## 0.3.5

### Patch Changes

- a3a164e: Prevents CLI from wiping ephemeral installs on subsequent installs

## 0.3.4

### Patch Changes

- e7c0708: Fix broken workspace dep for manifest and improve cli logging

## 0.3.3

### Patch Changes

- 3619547: CLI add command supports --debug flag

## 0.3.2

### Patch Changes

- cf0aaf2: CLI ensures manifest is downloaded during add command

## 0.3.1

### Patch Changes

- aa7d53d: Fixes broken cli lib dependency install after scope rename to @maratus-lib/

## 0.3.0

### Minor Changes

- 19eb5ee: Synchronises versions of @maratus/cli and deps

### Patch Changes

- Updated dependencies [19eb5ee]
  - @maratus/codemod-runner@0.1.1

## 0.2.0

### Minor Changes

- 9a5f845: Introduces @maratus/manifest and local repo mode in CLI

## 0.1.0

### Minor Changes

- 479324d: Publish the initial public Maratus packages, including the CLI, platform binaries, codemod runner, codemods, runtime libraries, and the first registry components: separator, button, focus-modality.

### Patch Changes

- Updated dependencies [479324d]
  - @maratus/codemod-runner@0.1.0
