---
'@maratus-lib/roving-focus': minor
'@maratus/manifest': patch
---

Adds `@maratus-lib/roving-focus`, hoisted from choice-control. `useRovingFocus(disabledBehavior)` keeps one item in a composite widget as its tab stop, the first selected navigable item or else the first navigable one, without React state, and its `moveFocus` moves focus with a navigation table, selecting the item it reaches when asked. `RADIO_NAVIGATION` wraps on all four arrows, and `LISTBOX_NAVIGATION` stops at the ends and adds `Home` and `End`.
