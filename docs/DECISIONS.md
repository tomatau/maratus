# Decisions

Each component and lib package keeps its product decisions, including API
shape, in its own `docs/decision-log.md`. Architecture and runtime decisions
stay in `docs/ARCHITECTURE.md` and `docs/RUNTIME.md`.

## What goes in

- A choice between real alternatives that shapes the package's API or
  behaviour.
- Not implementation details, bug fixes, or anything a requirement or doc
  already states; link to those instead.

## Format

Follow the peer logs, such as `components/button/docs/decision-log.md`:

- The title, `# <Package> decision log`, and the shared opening paragraph.
- One entry per decision, newest first, headed by the decision as a short
  claim and its date: `## The hook owns the checked state (2026-11-26)`.
- Three bullets, each one to three lines:
  - **Decision:** what was chosen, citing its requirement IDs where it has
    any.
  - **Why:** the reason.
  - **Ruled out:** the alternatives and why they lost.

Keep entries this short. A decision that needs more belongs in a requirement
or doc, which the entry links to.
