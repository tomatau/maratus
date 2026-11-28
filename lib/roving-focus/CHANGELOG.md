# @maratus-lib/roving-focus

## 0.1.0

### Minor Changes

- 82ee763: Adds `@maratus-lib/roving-focus`, hoisted from choice-control. `useRovingFocus(disabledBehavior)` keeps one item in a composite widget as its tab stop, the first selected navigable item or else the first navigable one, without React state, and its `getItemProps` adds an item's `tabindex` and navigation keys, after the consumer's `onKeyDown`, moving focus with a navigation table and selecting the item focus reaches when asked. `RADIO_NAVIGATION` wraps on all four arrows, and `LISTBOX_NAVIGATION` stops at the ends and adds `Home` and `End`.
