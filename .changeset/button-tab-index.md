---
'@maratus-registry/button': patch
'@maratus/manifest': patch
---

A disabled button with `disabledBehavior="focusable"` now keeps a negative `tabIndex` that you set, instead of changing it to `0`.
