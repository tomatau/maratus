---
"@maratus/cli": patch
"@maratus/cli-darwin-arm64": patch
"@maratus/cli-darwin-x64": patch
"@maratus/cli-linux-x64": patch
"@maratus/cli-win32-x64": patch
"@maratus-codemod/rewrite-internal-imports": patch
"@maratus/manifest": patch
---

`maratus add` now rewrites imports of `@maratus-lib/*` to the copied lib files when `layout.barrel` is `false`, which is the default. The rewritten paths follow the configured file names, and type-only imports stay type-only.
