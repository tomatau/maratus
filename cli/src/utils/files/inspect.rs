#![expect(
  clippy::disallowed_methods,
  reason = "this is where the CLI touches files"
)]

use super::FilesError;
use std::path::Path;
use std::{fs, io};

pub fn exists(path: &Path) -> Result<bool, FilesError> {
  path.try_exists().map_err(|source| FilesError::Inspect {
    path: path.to_owned(),
    source,
  })
}

pub fn is_link(path: &Path) -> bool {
  fs::symlink_metadata(path).is_ok_and(|found| found.is_symlink())
}

pub fn is_file(path: &Path) -> Result<bool, FilesError> {
  match fs::metadata(path) {
    Ok(metadata) => Ok(metadata.is_file()),
    Err(error)
      if matches!(
        error.kind(),
        io::ErrorKind::NotFound | io::ErrorKind::NotADirectory
      ) =>
    {
      Ok(false)
    }
    Err(source) => Err(FilesError::Inspect {
      path: path.to_owned(),
      source,
    }),
  }
}
