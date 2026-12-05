# Link decision log

Product decisions, including API shape, newest first: the choice made, why,
and the alternatives ruled out. Implementation details, bug fixes, and
anything a requirement or doc already states stay out; link to them instead.

## useLink takes the root (2026-12-05)

- **Decision:** `useLink` takes the same `as` as `Link`, defaulting to `a`,
  and accepts `mode` only for React component roots (PRD-005, PRD-006).
- **Why:** an intrinsic root and a React adapter can share a mode but filter
  props differently, so the hook needs the root, not just the mode.
- **Ruled out:** a separate intrinsic-root flag, which duplicated `as`, and
  `mode` without `as` for intrinsic roots, a second way to say the same thing.

## Themes own link underlines (2026-12-04)

- **Decision:** the theme supplies every underline value, including the
  loading cue, and an unset line token reverts to the browser's (PRD-047,
  [State Tokens](../../../docs/COMPONENTS.md#state-tokens)).
- **Why:** the underline marks a link apart from text. The cost: `revert`
  also skips CSS resets, so removing it takes all four line tokens set to
  `none`.
- **Ruled out:** no fallback, and a default underline on custom and loading
  links.

## React adapters own their destination (2026-12-04)

- **Decision:** apply placeholder filtering only to intrinsic roots
  (REQ-010, REQ-015, REQ-018, PRD-035, PRD-036).
- **Why:** an adapter can derive its destination from a prop such as `to`.
  Link cannot infer the rendered destination from its input props.
- **Ruled out:** requiring the adapter to supply its resolved `href` as a
  second destination. The two values could disagree.

## Loading preserves a permitted anchor role (2026-12-03)

- **Decision:** keep a permitted authored role on an anchor, including while
  loading removes its `href` (PRD-027).
- **Why:** an anchor may serve as a tab or menu item. The role tells assistive
  technology how it fits into that widget throughout loading.
- **Ruled out:** forcing `role="link"` on every loading anchor, which would
  change the widget role during the transition.

## A loading anchor drops its destination (2026-12-03)

- **Decision:** a loading anchor drops `href`, and `disabledBehavior` decides
  its tab stop, as on Button (PRD-013, PRD-014).
- **Why:** a disabled link should offer no destination, and ARIA in HTML
  advises against `aria-disabled` beside `href` (REQ-017).
- **Ruled out:** keeping `href` and only cancelling activation, which leaves
  the browser other ways to follow it.

## React roots name their mode (2026-12-03)

- **Decision:** infer the mode for intrinsic roots, and require `mode` in the
  types for React component roots. At runtime, a React root without one is
  native (PRD-002).
- **Why:** a router link can render a real anchor, which Link cannot see from
  the component. The types already catch a missing mode, so JavaScript
  callers get the common case instead of a crash.
- **Ruled out:** inferring custom mode for every root but `a`, which gave
  such a link a redundant role and tab stop, and throwing without a mode.

## Area is a thin native mode (2026-12-03)

- **Decision:** `area` mode adds no class, role, tab stop, or loading state
  (PRD-005, PRD-033).
- **Why:** HTML already gives an area with `href` its semantics and
  activation, and the consumer owns the image map's appearance.
- **Ruled out:** treating `area` as a custom root, which added a role and tab
  stop, and a loading state, which stays in potential scope.
