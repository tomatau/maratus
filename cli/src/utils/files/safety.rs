//! Refuses places that writing through could surprise a person.

#![expect(
  clippy::disallowed_methods,
  reason = "this is where the CLI touches files"
)]

use super::FilesError;
use std::path::Path;
use std::{fs, io};

pub fn workspace(project: &Path) -> Result<tempfile::TempDir, FilesError> {
  let temp = project.join(std::env::temp_dir());
  let failed = |source| FilesError::Temp {
    path: temp.clone(),
    source,
  };
  let temp_location = fs::canonicalize(&temp).map_err(failed)?;
  let project =
    fs::canonicalize(project).map_err(|source| FilesError::Inspect {
      path: project.to_owned(),
      source,
    })?;
  if temp_location.starts_with(project) {
    return Err(FilesError::TempInProject(temp));
  }
  tempfile::Builder::new()
    .prefix("maratus-")
    .tempdir_in(&temp)
    .map_err(failed)
}

/// Refuses symlinks and wrong file types on a planned destination below its
/// base.
pub fn check_destination(base: &Path, path: &Path) -> Result<(), FilesError> {
  let relative = path.strip_prefix(base).map_err(|_| FilesError::Outside {
    path: path.to_owned(),
    base: base.to_owned(),
  })?;
  let mut prefix = base.to_owned();
  for component in relative.components() {
    prefix.push(component);
    let found = match fs::symlink_metadata(&prefix) {
      Ok(found) => found,
      Err(error) if error.kind() == io::ErrorKind::NotFound => break,
      Err(source) => {
        return Err(FilesError::Inspect {
          path: prefix,
          source,
        });
      }
    };
    let (fits, needs) = if prefix == path {
      (found.is_file(), "file")
    } else {
      (found.is_dir(), "folder")
    };
    if !fits {
      return Err(FilesError::NotPlain {
        path: prefix,
        needs,
      });
    }
  }
  Ok(())
}
