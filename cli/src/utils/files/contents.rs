#![expect(
  clippy::disallowed_methods,
  reason = "this is where the CLI touches files"
)]

use super::FilesError;
use std::path::Path;
use std::{fs, io};

pub fn read(path: &Path) -> Result<Option<String>, FilesError> {
  match fs::read_to_string(path) {
    Ok(text) => Ok(Some(text)),
    Err(error) if error.kind() == io::ErrorKind::NotFound => Ok(None),
    Err(source) => Err(FilesError::Read {
      path: path.to_owned(),
      source,
    }),
  }
}

pub fn read_bytes(path: &Path) -> Result<Vec<u8>, FilesError> {
  fs::read(path).map_err(|source| FilesError::Read {
    path: path.to_owned(),
    source,
  })
}

pub fn read_bytes_if_present(
  path: &Path,
) -> Result<Option<Vec<u8>>, FilesError> {
  match fs::read(path) {
    Ok(bytes) => Ok(Some(bytes)),
    Err(error) if error.kind() == io::ErrorKind::NotFound => Ok(None),
    Err(source) => Err(FilesError::Read {
      path: path.to_owned(),
      source,
    }),
  }
}

/// Writes a file, and creates any folders it needs.
pub fn write(
  path: &Path,
  contents: impl AsRef<[u8]>,
) -> Result<(), FilesError> {
  if let Some(folder) = path.parent() {
    fs::create_dir_all(folder).map_err(|source| FilesError::CreateFolder {
      path: folder.to_owned(),
      source,
    })?;
  }
  fs::write(path, contents).map_err(|source| FilesError::Write {
    path: path.to_owned(),
    source,
  })
}
