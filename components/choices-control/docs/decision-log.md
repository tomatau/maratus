# ChoicesControl decision log

Product decisions, including API shape, newest first: the choice made, why,
and the alternatives ruled out. Implementation details, bug fixes, and
anything a requirement or doc already states stay out; link to them instead.

## Options are selected, not checked (2026-11-28)

- **Decision:** listbox options style a `--selected` state through new
  `--ara-color-control-*--selected` theme tokens, apart from the `--checked`
  state checkboxes use.
- **Why:** an option's ARIA state is `aria-selected`, not `aria-checked`, and
  one concept takes one word. A design system can still give both the same
  values.
- **Ruled out:** reusing `--checked` for options.

## The multi-select listbox toggles on Space (2026-11-28)

- **Decision:** moving focus leaves the selection unchanged, and `Space`
  toggles the focused option (PRD-026, REQ-060).
- **Why:** it is the APG's recommended model, which needs no modifier keys
  while moving.
- **Ruled out:** the APG's alternative model, where moving focus unselects
  every other option unless `Shift` or `Control` is held.

## Only the native mode can be left out (2026-11-28)

- **Decision:** `mode` defaults to `checkboxes` (GPRD-003), and the custom
  modes must still be named.
- **Why:** the custom modes take the same options as the native one, so
  leaving `mode` out of them would silently render checkboxes.
- **Ruled out:** making `mode` optional for every mode.
