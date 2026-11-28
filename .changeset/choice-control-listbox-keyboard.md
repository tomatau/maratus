---
'@maratus-registry/choice-control': minor
---

Gives the custom listbox a roving tab stop and keyboard selection, following the APG listbox. The selected option, or the first enabled one, is the listbox's only tab stop. `Down Arrow` and `Up Arrow` move focus and select, stopping at the ends, `Home` and `End` move to the first and last options, and `Space` selects the focused option. Natively disabled options are skipped, and readonly, loading, and focusable disabled options take focus without being selected. The hook now owns each option's `tabindex`, so `ListboxOptionOptions` no longer accepts `tabIndex`; remove any `tabIndex` set on listbox options.
