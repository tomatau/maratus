# Props decision log

Product decisions, including API shape, newest first: the choice made, why,
and the alternatives ruled out. Implementation details, bug fixes, and
anything a requirement or doc already states stay out; link to them instead.

## The activation helpers share one suppression contract (2026-11-29)

- **Decision:** `activateOnEnter`, `activateOnSpace`, and `activateAsButton`
  take `{ isSuppressed }` and suppress alike: as `suppressActivation` does,
  with no click (PRD-017, PRD-025, PRD-027). Each composes the same private
  single-purpose primitives.
- **Why:** consistent helpers are predictable to call, and a named option
  reads better than a bare boolean beside the props. A root that needs both
  keys gets one helper rather than nesting two that each suppress.
- **Ruled out:** an `activateOnEnter` without suppression for callers to
  wrap, and a bare boolean argument. `suppressActivation` keeps its boolean,
  since its name already says what the flag means.
