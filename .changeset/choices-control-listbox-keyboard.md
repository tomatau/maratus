---
'@maratus-registry/choices-control': minor
'@maratus/manifest': patch
---

Gives the custom multi-select listbox a roving tab stop and keyboard toggling, following the APG listbox's recommended selection model. The first selected option, or the first enabled one, is the listbox's only tab stop. `Down Arrow` and `Up Arrow` move focus, stopping at the ends, `Home` and `End` move to the first and last options, and `Space` toggles the focused option, while moving focus leaves the selection unchanged. Natively disabled options are skipped, and readonly, loading, and focusable disabled options take focus without being toggled. The hook now owns each option's `tabindex`, so `ListboxOptionOptions` no longer accepts `tabIndex`; remove any `tabIndex` set on listbox options.
