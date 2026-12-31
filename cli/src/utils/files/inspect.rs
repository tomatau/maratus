#![expect(
  clippy::disallowed_methods,
  reason = "this is where the CLI touches files"
)]

use super::FilesError;
use std::fs;
use std::path::Path;

pub fn exists(path: &Path) -> Result<bool, FilesError> {
  path.try_exists().map_err(|source| FilesError::Inspect {
    path: path.to_owned(),
    source,
  })
}

pub fn is_link(path: &Path) -> bool {
  fs::symlink_metadata(path).is_ok_and(|found| found.is_symlink())
}
