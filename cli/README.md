# Maratus CLI

Sets up Maratus in a project, and copies components into it.

A Rust rewrite is replacing the Go CLI here. The Go code is frozen, and goes when the
rewrite is published.

- What it does: [requirements.md](requirements.md)
- Where code goes: [docs/architecture.md](docs/architecture.md)
- How it is tested: [docs/test-design.md](docs/test-design.md)

Build and test it with `just cli-test`. `just test-integration cli` runs the older Go tests.
