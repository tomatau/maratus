# Test design

How each surface is driven, and which boundaries are faked. A test that bypasses this
is drift. The suite never imports CLI code, so it judges a binary written in any
language. `MARATUS_BIN` names the binary under test.

## Surfaces

- **`maratus`** (help, global flags): run the binary, and check output and exit status.
- **`maratus init`**: run the binary in a temporary project, and check the written
  config. Prompts run in a real pseudo-terminal through Bun's `terminal` option. Tests
  press keys and check the outcome, never the drawn frames.
- **`maratus add`**: run the binary in a temporary project, and check the files,
  `maratus-components.json`, theme file, output, and exit status.
- **`maratus add` inside the repository**: run the binary in a temporary folder with its
  own `repo.yml` and fixture workspaces, and check that no package manager ran.
- **Import rewriting**: the codemod packages own the rewriting rules and their tests.
  `add` owns the requests it sends and what it does with the replies.

## Layers

- **System, a few:** the published CLI with the real npm registry and package managers.
  This is the consumer smoke test. Pull requests cover npm and pnpm. Runs on `main` add
  Bun, Yarn 1, Yarn 4, and Deno. `_consumer-smoke.sh` holds the steps, and pins each
  manager's major version.
- **System, before release:** the built binary with the real codemods, registry, and lib
  packages. Every component is added, and a few configs between them cover each style,
  layout, barrel, and file naming option. Every import must resolve, and the result must
  typecheck. The suite checks stylesheet paths separately because TypeScript's wildcard
  declarations do not prove the files exist. It runs from the repository root in local
  workspace mode, so no package manager is needed during installation. This runs in its
  own job on `main`, and a failure blocks the stable publish.
- **Contract:** `just test-contract` runs both sides. See below.
- **Functional, most tests:** `just test cli` runs them. Bun tests, one table per behaviour, run concurrently, with
  fake codemods.
- **Unit:** none planned. A table earns a place only for an algorithm whose cases are
  hard to see through `add`.

## Functional test boundaries

- **Real:** the binary, the filesystem, and the terminal. A few cases run the binary
  through the npm package's wrapper, laid out as an install lays it out.
- **Faked:** the package manager, by a script on `PATH` that records its arguments and
  folder. It installs small fixture packages into the folder it runs in, and can edit
  `package.json`, write a lockfile, fail, or wait to be stopped. The format command is
  the same kind of script.
- **Faked:** the codemod runner, by a script that the fake package manager installs with
  the fixture packages. It records each request, and replies from the contract cases or
  with the sources unchanged. It can also fail, or send a malformed reply.

## Codemod contract

The CLI sends the runner one JSON request file and reads one JSON reply. The contract is
a small set of fixed files in [`contracts/codemods`](../../contracts/codemods/README.md),
between the two sides. Each is written by hand, and holds a request and its reply. A
request names package folders that the codemod reads, so each case has a small fixture
package beside it. Paths are relative to the project. Neither side generates the files,
and each side checks itself against them without running the other.

- **CLI:** `add` sends the request in each file, and writes the sources in its reply.
- **Codemods:** given the request in each file, the real codemod returns its reply.
- **Runner:** one file goes through the real runner as a process, to prove the file and
  output format.

A side that drifts fails its own suite. A changed contract file runs both suites.

`add` installs the codemods that the latest manifest names, so an older CLI can meet a
newer codemod. Existing contract files keep that safe:

- **Compatible change:** existing files still pass unedited. New files may be added.
- **Breaking change:** an existing file must be edited or removed. The same change raises
  the manifest's `version`, and an older CLI then asks the user to upgrade.

## Proved without a test

The compiler rules these out, so no test repeats them.

- **Unknown config values:** each option parses into a closed type. One table still
  checks the messages users see.
- **Missing package manager cases:** exhaustive matches, with no catch-all arm.
- **Installing nothing:** the install step takes a non-empty list.
- **Swapped source and destination:** package paths and project paths are separate types.
- **An unmapped failure:** every error kind has a message, or the build fails.
