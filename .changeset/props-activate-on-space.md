---
'@maratus-lib/props': minor
---

Adds `activateOnSpace(props, isSuppressed)`, which gives a custom root a native checkbox's `Space`: `onKeyDown` prevents the page from scrolling, and `onKeyUp` clicks the element after the consumer's handler, unless that handler prevents default. When suppressed, it also suppresses the consumer's activation, as `suppressActivation` does, and makes no click.
