---
'@maratus-registry/choice-control': minor
'@maratus-registry/choices-control': minor
'@maratus/manifest': patch
---

Adds default styles to choice-control and choices-control, as boolean-control has. Each root takes a `choiceControl` or `choicesControl` class, and each item a `choiceControlItem` or `choicesControlItem` class, with `--ara-choice-control-*` and `--ara-choices-control-*` tokens. Roots style hover, focus-visible, disabled, invalid, readonly, and loading; items style hover, focus-visible, checked, selected, and disabled, each through the background, border, foreground, and shadow. An item's `appearance` token defaults to `auto`, so the browser draws a native radio or checkbox until a consumer sets `none`, and its `accent-color` follows the checked background. Listbox options read four new theme tokens, `--ara-color-control-bg--selected`, `--ara-color-control-detail--selected`, `--ara-color-control-fg--selected`, and `--ara-shadow-control--selected`. Both registry packages now take `clsx` as a peer dependency.
