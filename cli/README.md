# Maratus CLI

Sets up Maratus in a project, and copies components into it.

A Rust rewrite is replacing the Go CLI here. The Go code is frozen, and goes when the
rewrite is published.

- What it does: [requirements.md](requirements.md)
- Where code goes: [docs/architecture.md](docs/architecture.md)
- How it is tested: [docs/test-design.md](docs/test-design.md)

Build and test it with `just cli-test`. `just cli-rust-lint` lints it, and `just cli-rust-format`
formats it. `just cli-build` and `just test-integration cli` still build and test the Go CLI.

`.prototools` pins the Rust toolchain. A Cargo from elsewhere, such as Homebrew, ignores the pin.
