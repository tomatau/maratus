# Roving focus decision log

Product decisions, including API shape, newest first: the choice made, why,
and the alternatives ruled out. Implementation details, bug fixes, and
anything a requirement or doc already states stay out; link to them instead.

## Items get their props through one getter (2026-11-28)

- **Decision:** `useRovingFocus` returns `containerRef` and `getItemProps`,
  which adds an item's navigation keys and `tabindex`.
- **Why:** every widget repeated the same recording, key handling, and
  `tabindex`, and a hook split into `moveFocus` and `record` could be wired
  halfway.
- **Ruled out:** exposing `moveFocus` and `record` separately.

## The DOM owns the tab stop (2026-11-28)

- **Decision:** items render `tabindex="-1"`, and a layout effect promotes one
  item to the tab stop (PRD-002), adding no React state and skipping the DOM
  when nothing it depends on changed (PRD-008).
- **Why:** an item's props are built one at a time, so a render cannot know
  whether a later item is selected. Reading the container after render gives
  the items in document order, however the consumer renders them, and state
  would cost a render on every arrow key.
- **Ruled out:** `aria-activedescendant`, which needs state, an `id` on every
  item, and its own scrolling; a value-based API, which breaks consumers and
  assumes render order; and a registry of item elements, which the container
  query makes unnecessary.
