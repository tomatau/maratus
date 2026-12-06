# Button decision log

Product decisions, including API shape, newest first: the choice made, why,
and the alternatives ruled out. Implementation details, bug fixes, and
anything a requirement or doc already states stay out; link to them instead.

## Custom roots are non-interactive (2026-12-06)

- **Decision:** consumers keep custom roots non-interactive, as on Link (see
  [Consumer Responsibilities](../requirements.md#consumer-responsibilities)),
  so a disabled, idle root cancels no click.
- **Why:** such a root has no browser action of its own to leave enabled.
- **Ruled out:** supporting interactive adapters by cancelling their native
  activation while disabled.

## A loading button suppresses activation (2026-12-05)

- **Decision:** loading cancels clicks and activation keys on operable roots,
  skips pointer-down handlers without cancelling them, and `disabledBehavior`
  decides the tab stop (PRD-017, PRD-018, PRD-020 to PRD-022).
- **Why:** a loading button must not act, but cancelling pointer-down would
  also take away the browser's focus default.
- **Ruled out:** only dropping the consumer's handlers, which leaves a React
  root's fallbacks and a custom root's click default in place.

## The focus ring follows the focused root (2026-12-05)

- **Decision:** focus styles need focus as well as the shared hook, with a
  style token and a solid fallback (PRD-004,
  [awaiting rows](../requirements.md#prospective),
  [State Tokens](../../../docs/COMPONENTS.md#state-tokens)).
- **Why:** the hook is set on every root at once, and a custom root under it
  may get no ring from the browser.
- **Ruled out:** styling every root with the hook, and no fallback.

## Only intrinsic custom roots filter native Button props (2026-12-05)

- **Decision:** a custom intrinsic root rejects and drops a fixed set of
  native Button props, such as `type` and `form`, and a React root keeps the
  props it declares (PRD-013, PRD-014).
- **Why:** intrinsic custom roots use a fixed prop contract, while React
  adapters can declare props with the same names.
- **Ruled out:** native Button props on every root, and filtering by mode,
  which strips an adapter's own props.

## useButton takes the root (2026-12-05)

- **Decision:** `useButton` takes the same `as` as `Button`, defaulting to
  `button`, and accepts `mode` only for React component roots (PRD-007,
  PRD-009, PRD-012).
- **Why:** an intrinsic root and a React adapter can share a mode but filter
  props differently, so the hook needs the root, not just the mode.
- **Ruled out:** `mode` without `as` for intrinsic roots, a second way to say
  the same thing.

## React roots name their mode (2026-12-05)

- **Decision:** infer the mode for intrinsic roots, and require `mode` in the
  types for React component roots. At runtime, a React root without one is
  native (PRD-012).
- **Why:** an adapter can render a native button, which Button cannot see from
  the component. The types already catch a missing mode, so JavaScript
  callers get the common case instead of a crash.
- **Ruled out:** inferring custom mode for every root but `button`, which lost
  such an adapter's `type` and `disabled`, and throwing without a mode.

## A focusable disabled button leaves its form alone (2026-11-29)

- **Decision:** a focusable disabled or loading submit or reset button does
  not submit or reset its form, and blocks implicit submission (PRD-006).
- **Why:** `aria-disabled` keeps the button focusable but changes nothing
  about its form behaviour, so it should still act as a disabled button
  does. Implicit submission clicks the form's default button, so cancelling
  that click blocks it as well.
- **Ruled out:** leaving the consumer to block the submission, as
  `aria-disabled` alone does.
