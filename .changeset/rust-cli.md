---
'@maratus/cli': minor
'@maratus/cli-darwin-arm64': minor
'@maratus/cli-linux-x64': minor
'@maratus/cli-win32-x64': minor
---

The CLI is rewritten in Rust.

- `add` works in a temporary folder, so Maratus's own packages never appear in your `package.json` or lockfile.
- `add` declares the npm packages that the added files import, installs the missing ones, and lists them.
- A failed or interrupted `add` leaves your project's files as they were.
- `add` keeps the files you changed. Where one would be lost, it stops and lists it, and `--overwrite` replaces it.
- `add` no longer takes `--style`. It uses the style in your config.
- `formatCommand` runs without a shell.
- `init` takes a flag for each option. It no longer replaces an existing config unless you give `--overwrite`.
- Intel Macs are no longer supported. The CLI runs on macOS with Apple silicon, Linux x64, and Windows x64.
