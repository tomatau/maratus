# Codemod contract

What the CLI asks a codemod to do, and what the codemod answers. These hand-written cases
belong to neither side. The CLI, the codemod runner, and each codemod check themselves
against them, so a side that drifts fails its own tests.

Each case has the exact runner `request.json`, the expected stdout `reply.json`, and a
`project/` directory. Run the runner with `project/` as its working directory. Request paths
are relative: internal import paths describe the project and its fetched package folders;
relative import paths describe the package's own source tree and rewritten layout.

Add a case to extend the contract. Editing or removing an existing case breaks it and
requires raising the manifest schema version. See [Test design](../../cli/docs/test-design.md#codemod-contract).
