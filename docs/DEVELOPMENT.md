# Development

How to work on Maratus locally. Testing rules live in [`TESTING.md`](./TESTING.md), and release rules in [`RELEASES.md`](./RELEASES.md).

## Setup

1. Install the tools listed in `.prototools` with `proto`.
2. Install the monorepo dependencies with `bun i`.
3. List the available commands with `just --list`.

## Run Tasks With `just`

- Run local tasks through `just` recipes. Moon runs the same package tasks in CI.
- Avoid running moon locally. Its task cache can replay stale output, for example a registry build that restores old lib version pins.
- Most recipes take an optional workspace and package: `just test components field` runs one package, `just test components` runs a workspace, and `just test` runs everything.

## Checks

| Recipe               | Runs                                                                                  |
| -------------------- | ------------------------------------------------------------------------------------- |
| `just test`          | The components' Cypress tests, and the CLI's tests against a fresh build.             |
| `just test-contract` | Both sides of each contract in `contracts/`.                                          |
| `just test-unit`     | `bun test` unit and server-rendering tests.                                           |
| `just typecheck`     | `bun check` over each package's tsconfigs, including `src/*.test-d.ts` files.         |
| `just lint`          | `oxlint`, and `clippy` for the CLI.                                                   |
| `just format-check`  | `oxfmt --check`, and `cargo fmt --check` for the CLI. `just format` writes the fixes. |
| `just traceability`  | The requirements traceability check in `.checks/traceability.py`.                     |

Run them for every package a change touches before opening a pull request.

## Create a Package

- Generate a package with `just generate component` or `just generate lib`. The templates live in `templates/`.
- Give each package a `requirements.md` and a `docs/test-design.md`. See [`TESTING.md`](./TESTING.md) for how tests cite requirements.
- New packages start at version `0.0.0`. Their first `minor` changeset releases `0.1.0`, and Changesets writes the `CHANGELOG.md`.
- A lib with nothing to render can drop the template's Cypress config and keep `bun test` only.

## Registry

- Rebuild the registry after changing a component's source, styles, or dependencies, or a lib's version: `just build tools build-registry`. `just build` also builds the codemods and packages.
- Commit the regenerated `registry/` files. CI fails when a fresh build changes them.
- Registry packages pin exact lib versions. After changing a lib version, rebuild the registry before running `bun install`, which cannot resolve a pin that no workspace matches.

## Try Components in a Consumer

From the repository root, the CLI uses the workspaces in `repo.yml` rather than npm. It does not run a package manager or edit dependency files. After `bun i` has linked the workspaces, run `just build` to build the local registry, manifest, and codemods, and `just cli-build` to build `cli/target/release/maratus`.

### Consumer Apps

`consumers/` holds one example app per style mode:

| Consumer           | Framework | Style          |
| ------------------ | --------- | -------------- |
| `vite-css-modules` | Vite      | `css-modules`  |
| `vite-raw-css`     | Vite      | `css-files`    |
| `next-tailwind`    | Next.js   | `tailwind-css` |

1. Add components with `just cli <consumer> add <component>`, for example `just cli vite-css-modules add button`.
2. Add the `separator` component too if it is not installed yet; each example app imports it.
3. Run the app from its directory with `bun run dev`, or check that it builds with `bun run build`.

`just cli` runs from the repository root and passes the consumer's config with `-c`. Each consumer git-ignores its installed components, theme styles, and `maratus-components.json`.

### Scratch Install

For a throwaway install, use the git-ignored `tmp/` directory:

1. Create `tmp/maratus.json` once with `just cli-tmp init`.
2. Add components with `just cli-tmp add <component>`.
3. Clear the installed source with `just clean-tmp-src` before trying again.

## Changesets

- Create a changeset with `just changeset add`.
- Check what would release with `just changeset status`.
- See [`RELEASES.md`](./RELEASES.md#changesets) for which packages to release and how to bump them.
