# Maratus CLI

Sets up Maratus in a project, and copies components into it.

- What it does: [requirements.md](requirements.md)
- Where code goes: [docs/architecture.md](docs/architecture.md)
- How it is tested: [docs/test-design.md](docs/test-design.md)

`just cli-build` builds it, and `just test cli` tests it. `just cli-lint` lints it,
`just cli-format` formats it, `just cli-format-check` checks the formatting, and
`just cli-typecheck` checks the types of the tests.

The npm package `@maratus/cli` wraps one binary for each platform: macOS arm64, Linux x64, and
Windows x64. CI builds each once, then tests, smoke tests, and publishes that build.

`.prototools` pins Rust, and Moon copies the version to `rust-toolchain.toml`. Change both together. A Cargo
from elsewhere, such as Homebrew, ignores the pin.
