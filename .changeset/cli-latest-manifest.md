---
"@maratus/cli": patch
"@maratus/cli-darwin-arm64": patch
"@maratus/cli-darwin-x64": patch
"@maratus/cli-linux-x64": patch
"@maratus/cli-win32-x64": patch
---

`maratus add` now installs the latest component versions every time, instead of reusing a manifest left by an earlier run. It also no longer fails on every second run in npm projects.
