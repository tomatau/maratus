# Releases

## Channels

- `latest` publishes stable releases from `main`.
- `pr` publishes ordinary pull request previews as snapshot versions.
- `rc` publishes release candidate builds from branches prefixed with `rc/`.

## Release Config

- `release.yml` file in root to document policy hat automation can reference.
- Records the PR snapshot version format.
- Records the active RC branch when one exists.

## PR Previews

- Ordinary pull requests publish snapshot versions.
- Snapshot versions include the pull request number, branch name, and a short commit hash.
- A version may look like `1.4.3-pr.128.my-branch.ab12`.
- The `pr` dist tag points to the most recently published ordinary PR preview.
- Consumers should use the exact snapshot version when they need a specific PR build.

## Release Candidates

- Branches prefixed with `rc/` publish ordered release candidate versions.
- RC versions use a format such as `2.0.0-rc.1`.
- The `rc` dist tag points to the current release candidate line.
- Only one active RC line should publish to `rc` at a time.

## Stable Releases

- `main` remains the stable release channel.
- Pushes to `main` validate and publish stable releases to `latest`.

## Changesets

- Release the registry (`@maratus-registry/*`), lib (`@maratus-lib/*`), and `@maratus/manifest` packages. Changesets ignores the `@maratus-component/*` source packages.
- A changeset that releases a component or codemod, or a change to registry metadata (`registry/*/package.json` or `meta.json`), must also release `@maratus/manifest`. The manifest pins each version that `maratus add` installs. CI's changeset check enforces this, including for packages released only because a dependency changed.
- CI's changeset check fails on a changeset that Changesets cannot read, such as one with a misspelt package name.
- A new package starts at `0.0.0`, and its first changeset is `minor`, which releases `0.1.0`.
- Before `1.0.0`, breaking changes are `minor`.
- Commit changesets in their own `changeset:` commit.
