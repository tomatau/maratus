# Button decision log

Product decisions, including API shape, newest first: the choice made, why,
and the alternatives ruled out. Implementation details, bug fixes, and
anything a requirement or doc already states stay out; link to them instead.

## React roots name their mode (2026-12-04)

- **Decision:** `useButton` takes the same `as` as `Button`, infers intrinsic
  roots, and requires `mode` for React component roots (PRD-009).
- **Why:** an adapter rendering a native button was treated as custom, losing
  `type` and `disabled`.
- **Ruled out:** inferring custom mode for every root but `button`.

## A custom root takes global attributes only (2026-11-29)

- **Decision:** with `mode: 'custom'`, `useButton` takes global attributes
  only, rejecting native button-only ones such as `type` and `form`
  (REQ-028).
- **Why:** a custom root can be any element, and button-only attributes mean
  nothing on one, so its props spread on any element.
- **Ruled out:** native button attributes on every root, which needed a
  workaround to spread on a non-button element.

## A focusable disabled button leaves its form alone (2026-11-29)

- **Decision:** a focusable disabled or loading submit or reset button does
  not submit or reset its form, and blocks implicit submission (PRD-006).
- **Why:** `aria-disabled` keeps the button focusable but changes nothing
  about its form behaviour, so it should still act as a disabled button
  does. Implicit submission clicks the form's default button, so cancelling
  that click blocks it as well.
- **Ruled out:** leaving the consumer to block the submission, as
  `aria-disabled` alone does.
