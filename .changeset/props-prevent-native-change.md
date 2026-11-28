---
'@maratus-lib/props': minor
---

Adds `preventNativeChange(props, { disabledState, isReadOnly })`, which refuses a change on a native checkbox or radio. While readonly, it keeps the consumer's `onClick` and cancels the click; while focusable disabled, it drops the consumer's activation and cancels the click.
