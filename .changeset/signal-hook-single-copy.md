---
'@maratus/cli': patch
'@maratus/cli-darwin-arm64': patch
'@maratus/cli-linux-x64': patch
'@maratus/cli-win32-x64': patch
---

The CLI builds one copy of `signal-hook` again, instead of two.
