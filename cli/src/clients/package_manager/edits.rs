//! The project files that an install may change.

use crate::utils::files::{self, FilesError};
use std::path::{Path, PathBuf};

const MANIFESTS: [&str; 3] = ["package.json", "deno.json", "deno.jsonc"];

/// A workspace keeps these at its root, above the project.
const SHARED: [&str; 11] = [
  "bun.lock",
  "bun.lockb",
  "pnpm-lock.yaml",
  "package-lock.json",
  "npm-shrinkwrap.json",
  "yarn.lock",
  "deno.lock",
  "pnpm-workspace.yaml",
  ".yarnrc.yml",
  ".pnp.cjs",
  ".pnp.loader.mjs",
];

/// Every such file in the project, there or not, and each shared one that a
/// parent folder has.
pub fn editable_files(project: &Path) -> Result<Vec<PathBuf>, FilesError> {
  let own = MANIFESTS.iter().chain(&SHARED);
  let mut paths: Vec<_> = own.map(|name| project.join(name)).collect();
  for folder in project.ancestors().skip(1) {
    for name in SHARED {
      let path = folder.join(name);
      // A dangling link is there too, and an install writes through it.
      if files::exists(&path)? || files::is_link(&path) {
        paths.push(path);
      }
    }
  }
  Ok(paths)
}
