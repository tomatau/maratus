---
'@maratus-registry/choice-control': minor
---

Gives custom radio items a roving tab stop and keyboard selection, following the APG radio group. The selected item, or the first enabled one, is the group's only tab stop. Arrow keys move focus and select, wrapping at the ends and skipping natively disabled items, and `Space` selects the focused item. Readonly, loading, and focusable disabled items take focus without being selected, and `Enter` does not select. The hook now owns each radio item's `tabindex`, so `RadioItemOptions` no longer accepts `tabIndex`; remove any `tabIndex` set on radio items.
