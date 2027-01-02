---
'@maratus/cli': minor
'@maratus/cli-darwin-arm64': minor
'@maratus/cli-linux-x64': minor
'@maratus/cli-win32-x64': minor
---

The config now names the package manager, so `add` no longer falls back to npm in an app inside a workspace.

- `init` asks for it, and starts on the one whose lockfile is in the folder, or the one that started the command. `--package-manager` sets it without asking.
- `add` reads `packageManager` from the config, and stops when it is missing. Add it to an existing config: `bun`, `deno`, `npm`, `pnpm`, or `yarn`.
