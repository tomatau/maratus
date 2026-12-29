# Field decision log

Product decisions, including API shape, newest first: the choice made, why,
and the alternatives ruled out. Implementation details, bug fixes, and
anything a requirement or doc already states stay out; link to them instead.

## An invalid label keeps its colour by default (2026-12-29)

- **Decision:** the label exposes `data-invalid`, and its invalid foreground
  token uses the same theme token as its default one (PRD-030, PRD-031).
- **Why:** field owns labels and errors, so a consumer can restyle an invalid
  label with one token. The error message and control already show the error,
  and a shared theme token changes both label colours together.
- **Ruled out:** the feedback colour by default, which would change the label
  of every invalid field, and a fallback in the CSS, which hides the default
  from the token list.

## A loading field stays editable (2026-12-28)

- **Decision:** loading marks the field busy and leaves its control editable
  (GPRD-008, PRD-019).
- **Why:** only the consumer knows whether an edit is safe while the field
  loads. A field that checks its value as someone types must not stop them.
- **Ruled out:** marking the control disabled, which told assistive technology
  it was unavailable while an input stayed editable.

## Controls own their styling (2026-11-28)

- **Decision:** each control's CSS module styles everything on its root,
  including the field-level states, with tokens that map only to theme
  tokens, the same ones field uses for each state. Field's control styles
  are a baseline any control or consumer overrides (PRD-028).
- **Why:** the control styles were written when field's only control was the
  text input, and stayed in field without a decision when text-control split
  out. Shared rules give every control one look per state, and equal-weight
  rules in two packages leave the winner to bundle order. Theme tokens
  already join button and link.
- **Ruled out:** field styling each control's own states; field-level states
  styled only in field; and control tokens that fall back to field tokens,
  which mixes two token layers.

## No helper for merging field control props (2026-11-27)

- **Decision:** field adds no helper for merging `fieldControlProps` and
  `validityHandlerProps` until one returns more than the API surface it adds.
