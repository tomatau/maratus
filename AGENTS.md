# Maratus - Agents Instructions

## Scope

- Build accessible React components under `components/` (one package per component).
- Use Bun as the primary dev tool.
- Use Cypress component testing for all component validation.

## Docs

Read the docs that cover the area you change before changing it.

- Operational principles: [`docs/PRINCIPLES.md`](docs/PRINCIPLES.md)
- Architecture decisions: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- Runtime/store decisions: [`docs/RUNTIME.md`](docs/RUNTIME.md)
- Package layout: [`docs/PACKAGES.md`](docs/PACKAGES.md)
- Component conventions: [`docs/COMPONENTS.md`](docs/COMPONENTS.md)
- Testing conventions: [`docs/TESTING.md`](docs/TESTING.md)
- Type conventions: [`docs/TYPES.md`](docs/TYPES.md)
- Package decision logs: [`docs/DECISIONS.md`](docs/DECISIONS.md)
- Releases and changesets: [`docs/RELEASES.md`](docs/RELEASES.md)
- Distribution and installation: [`docs/PRODUCTIONISATION.md`](docs/PRODUCTIONISATION.md)
- Local development: [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md)

## Accessibility Baseline

- WCAG 2.2 AA
- WAI-ARIA specification
- Native HTML semantics as primary default
- WAI-ARIA APG patterns for custom widgets when applicable

## How We Extract Requirements

For each component:

1. Identify normative sources (HTML, ARIA, WCAG, APG if relevant).
2. Create `requirements.md` in the component package with IDs (e.g. `REQ-001`) and source links.
3. Mark each requirement as `MUST` or `SHOULD`.
4. Map each requirement to a Cypress component test.

## Requirement Writing

- Requirements translate normative specs into testable component rules.
- Each requirement must be:
  - normative
  - testable
  - independent
  - source-backed
- Prefer observable DOM, ARIA, and keyboard outcomes over abstract wording.
- Use exact spec obligations where possible instead of paraphrased policy.
- Prefer specific spec-defined attributes, states, and behaviours over umbrella requirement statements.
- For interactive components, requirements must explicitly cover each supported interaction path and the disabled-state behaviour for that path.
- Record allowed alternatives explicitly when the spec defines them.
- Record relevant spec-defined prohibitions and not-recommended cases when they affect the component contract.
- Organize the matrix with explicit columns for:
  - `ID`
  - `Level`
  - `Requirement`
  - `Source`
  - `Applicability`
- Use `Applicability` to distinguish:
  - `Current`
  - `Potential`
  - `N/A`
- When a requirement applies in a specific mode, variant, or state, include that condition explicitly in the requirement.
- Keep spec-derived requirements in a normative matrix.
- Put a spec rule that applies across components in the root `requirements.md` as a `GREQ`, with its `Level` and `Source`. Put a library policy that applies across components there as a `GPRD`.
- A package applies a shared rule by listing its ID under `Global Requirements`, and tests cite that ID. Add a package `REQ` or `PRD` only for what is specific to that component.
- Capture UX, DX, and library-policy decisions in a separate product requirements section.
- Give the product table the columns `ID`, `Requirement`, `Surfaces` when its rows differ by surface, and `Applicability`. Product rows are library policy, so they have no `Level` or `Source`.

## Enforcement Strategy

A component is "done" when:

- Cypress component tests pass.
- Keyboard behaviour tests pass (if interactive).
- Semantics/ARIA assertions pass.
- Axe checks in the Cypress AXE functional tests report no violations.
