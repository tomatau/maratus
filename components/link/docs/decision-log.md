# Link decision log

Product decisions, including API shape, newest first: the choice made, why,
and the alternatives ruled out. Implementation details, bug fixes, and
anything a requirement or doc already states stay out; link to them instead.

## A loading link keeps its destination (2026-12-27)

- **Decision:** a loading link with `href` works as usual, and Link takes no
  `disabledBehavior` (GPRD-008, PRD-013). An intrinsic anchor loading without
  `href` reads as a disabled link until one arrives (PRD-034).
- **Why:** the page can be loading when the destination is already known. When
  it is not, the missing `href` makes the link unavailable, and loading says
  that a link is coming.
- **Ruled out:** dropping a supplied `href` while loading, which blocked a
  working link, and a generic placeholder, which hid the coming link from
  assistive technology.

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
