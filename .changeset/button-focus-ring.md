---
'@maratus-registry/button': minor
'@maratus/manifest': patch
---

Button applies its focus styles only to the focused root. Previously, every button took the focus colours while the keyboard was in use. Set `--ara-border-control-focus-style` in the theme, or `--ara-button-focus-style` on a button, to change the outline style. Button uses a solid outline when the style token is unset.
