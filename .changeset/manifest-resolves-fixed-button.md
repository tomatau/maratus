---
'@maratus/manifest': patch
---

The manifest points at `@maratus-registry/button@0.8.2`, which installs `@maratus-lib/props@0.4.1`. The previous manifest resolved to a button whose props dependency used `workspace:*`, so `maratus add button` failed to install.
