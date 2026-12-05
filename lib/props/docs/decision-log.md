# Props decision log

Product decisions, including API shape, newest first: the choice made, why,
and the alternatives ruled out. Implementation details, bug fixes, and
anything a requirement or doc already states stay out; link to them instead.

## Link activation suppresses Enter alone among keys (2026-12-03)

- **Decision:** when suppressed, `activateOnEnter` cancels Enter on keydown
  and keyup and retains the shared pointer-handler suppression (PRD-025).
- **Why:** Enter activates a link. Space and other keys retain their browser
  behaviour, including scrolling and sequential focus.
- **Ruled out:** reusing button key suppression for links, because it also
  cancels Space.

## The activation helpers share one suppression contract (2026-11-29)

- **Decision:** `activateOnEnter`, `activateOnSpace`, and `activateAsButton`
  take `{ isSuppressed }` and suppress as `suppressActivation` does (PRD-017,
  PRD-025, PRD-027), with one [Enter exception](#link-activation-suppresses-enter-alone-among-keys-2026-12-03).
- **Why:** consistent helpers are predictable to call, and a named option
  reads better than a bare boolean beside the props. A root that needs both
  keys gets one helper rather than nesting two that each suppress.
- **Ruled out:** an `activateOnEnter` without suppression for callers to
  wrap, and a bare boolean argument. `suppressActivation` keeps its boolean,
  since its name already says what the flag means.
