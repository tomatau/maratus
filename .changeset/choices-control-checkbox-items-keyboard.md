---
'@maratus-registry/choices-control': minor
---

Gives custom checkbox items focus and keyboard activation, as boolean-control's custom root has. Each item takes `tabIndex` `0`, or `-1` while natively disabled or loading, unless the consumer passes one, and `Space` calls the consumer's `onClick` after its key handler unless that handler prevents default. `Space` on a focused item no longer scrolls the page, and `disabledBehavior: 'focusable'` keeps a disabled or loading item in the tab order. `CheckboxItemRenderProps` now has `tabIndex`.
