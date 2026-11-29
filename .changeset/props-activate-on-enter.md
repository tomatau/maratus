---
'@maratus-lib/props': minor
---

Adds `activateOnEnter(props, { isSuppressed })`, which gives a custom root a native link's `Enter`, a click on keydown after the consumer's `onKeyDown`, and `activateAsButton(props, { isSuppressed })`, which gives it a native button's `Enter` and `Space`. When suppressed, both suppress the consumer's activation as `suppressActivation` does and make no click.
