# Codemod contract cases

These hand-written cases live with the CLI test fixtures so its fake runner and the real
codemod tests can both read them without importing each other's code. They are not shipped
with either package.

Each case has the exact runner `request.json`, the expected stdout `reply.json`, and a
`project/` directory. Run the runner with `project/` as its working directory. Request paths
are relative: internal import paths describe the project and its fetched package folders;
relative import paths describe the package's own source tree and rewritten layout.

Add a case to extend the contract. Editing or removing an existing case breaks it and
requires raising the manifest schema version. See [Test design](../../../docs/test-design.md#codemod-contract).
