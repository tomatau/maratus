# Testing

## Local Commands

- `just test` runs package-level functional tests. The CLI's run its built binary in temporary projects.
  Set `MARATUS_BIN` to an absolute path to judge another binary.
- `just test-unit` runs package-level unit test tasks.
- `just test-contract` runs contract tests, in `*.contract.test.ts` files: both sides of a boundary check the same cases in `contracts/`.
- `just test-system` builds the CLI and workspace artefacts, then installs and checks every component.
- `just typecheck` runs package-level type checks with `bun check`, including type test files.
- `just traceability` checks that every current requirement is cited by a test.

## Component Test Structure

- Group larger Cypress specs by behaviour area.
- Use groups such as `accessibility`, `rendering customisation`, `native controls`, `non-native roots`, `controlled state`, and component-specific state domains.
- Keep requirement IDs in test names for traceability.
- Avoid long flat specs when groups improve navigation or failure diagnosis.
- Keep tests focused on one behaviour path unless a short sequence proves the behaviour.
- `spec/playground.cy.tsx` files are git-ignored experiments. They cite no requirement IDs, and CI and the traceability check never see them.

## Common Root Prop Tests

- Use shared Cypress helpers for common root prop support.
- Build props with `createCommonRootProps(...)` from one test-owned definition.
- Assert relevant subsets with `assertSupportsProps(...)`.
- Keep component values, aliases, and prop subsets in the component spec.
- Keep rendering and assertion mechanics in the helper.
- Cover representative common props: `className`, `id`, `lang`, `style`, `title`, `dir`, `tabIndex`, `data-*`, event handlers, and `ref`.
- Sample event handlers across interaction families instead of exhaustively testing every React DOM event.

## Hook Tests

- Unit-test each hook in `src/useX.test.tsx`, under `describe(useX)`, with Bun.
- Render with `renderToString` from `react-dom/server`, because a hook's returned props need no browser.
- Keep hook and component parity tests there.
- Keep behaviour that needs a real browser, such as focus, keyboard, and events, in Cypress.

## CI Split

- `test-unit` runs Moon `:test-unit` tasks.
- `test-functional` runs Moon `:test` tasks and executes Cypress component tests.
- `test-functional-platforms` runs the CLI's functional tests against the built binary on every published platform.
- `test-contract` runs Moon `:test-contract` tasks on the same platforms.
- `test-system` runs Moon `:test-system` tasks. It checks all installed components on Linux and gates stable publishing.
- `cli-smoke` validates the packaged CLI after CLI artefacts build.
- `consumer-smoke` adds components to a new project with the published CLI, once for each
  package manager. `.github/workflows/_consumer-smoke.sh` holds its steps.

## CI Checks

- `lint-format` runs Moon `:lint`, `:format-check`, and `:typecheck` tasks, then the traceability check.

## CI Gating

- `ci-context` computes affected flags before the test workflows start.
- `test-unit` and `test-functional` only run when their task family is affected.
- `test-functional-platforms` and `cli-smoke` only run when CLI changes are affected.
- `test-contract` also runs when only its own inputs change.
- `test-system` runs only on `main`, when its inputs change or stable publishing is due.
- `consumer-smoke` runs after every successful publish. PR runs cover npm and pnpm. Stable releases cover npm, pnpm, Bun, Yarn 1, Yarn 4, and Deno, and check that components bundle and match the latest versions, because PR runs install the stable manifest.
