---
'@maratus-registry/separator': patch
'@maratus/manifest': patch
---

- Separators stay visible when `--ara-separator-thickness`, `--ara-separator-style`, or `--ara-separator-detail` is unset. Previously, an unset token hid the separator. Separator uses a solid rule when the style token is unset.
- `--ara-separator-style` now styles vertical separators too. Previously, they were always solid.
