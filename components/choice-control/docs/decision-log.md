# ChoiceControl decision log

Product decisions, including API shape, newest first: the choice made, why,
and the alternatives ruled out. Implementation details, bug fixes, and
anything a requirement or doc already states stay out; link to them instead.

## Options are selected, not checked (2026-11-28)

- **Decision:** listbox options style a `--selected` state through new
  `--ara-color-control-*--selected` theme tokens, apart from the `--checked`
  state radios use.
- **Why:** an option's ARIA state is `aria-selected`, not `aria-checked`, and
  one concept takes one word. A design system can still give both the same
  values.
- **Ruled out:** reusing `--checked` for options.

## Selection follows focus in the single-select listbox (2026-11-28)

- **Decision:** arrow keys, `Home`, and `End` select the option they reach
  (PRD-030), as in the radio items.
- **Why:** it matches the radio items and the APG's own listbox examples. The
  APG warns that following focus can hurt where selecting is costly, so an
  opt-out can follow if a consumer needs one.
- **Ruled out:** moving focus only, and selecting with `Space`, which the APG
  does not list for a single-select listbox.

## The select stays natively disabled and keeps onChange (2026-11-28)

- **Decision:** the select takes no `disabledBehavior`, so passing one is a
  type error (PRD-023), and a readonly select still passes `onChange` through
  (PRD-007).
- **Why:** the hook cannot cancel a select's change, so a focusable or
  readonly select would stay operable unless the consumer controls its value.
- **Ruled out:** `aria-disabled` on a focusable select; silently ignoring a
  `disabledBehavior` passed to the select; and blocking a readonly select's
  change in the hook.

## A focusable disabled radio keeps its name (2026-11-28)

- **Decision:** a focusable disabled radio drops `required` but keeps `name`
  (PRD-021, PRD-022).
- **Why:** a radio's `name` also defines its group, so dropping it would take
  the radio out of arrow-key navigation and make it its own tab stop. Only a
  checked focusable radio still submits, and the consumer owns `checked`.
- **Ruled out:** dropping `name`, as boolean-control's checkbox does.
