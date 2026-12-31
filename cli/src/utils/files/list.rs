#![expect(
  clippy::disallowed_methods,
  reason = "this is where the CLI touches files"
)]

use super::FilesError;
use std::path::{Path, PathBuf};
use std::{fs, io};

/// The names of the folders directly inside `folder`, sorted. A missing folder
/// has none.
pub fn folders(folder: &Path) -> Result<Vec<String>, FilesError> {
  let failed = |source| list_error(folder, source);
  let entries = match fs::read_dir(folder) {
    Ok(entries) => entries,
    Err(error) if error.kind() == io::ErrorKind::NotFound => {
      return Ok(Vec::new());
    }
    Err(error) => return Err(failed(error)),
  };

  let mut names = Vec::new();
  for entry in entries {
    let entry = entry.map_err(failed)?;
    if entry.file_type().map_err(failed)?.is_dir()
      && let Ok(name) = entry.file_name().into_string()
    {
      names.push(name);
    }
  }
  names.sort();
  Ok(names)
}

/// Returns regular files under a source folder, without following embedded
/// links.
pub fn tree(folder: &Path) -> Result<Vec<PathBuf>, FilesError> {
  // `walk` checks only what is inside, so a linked `folder` is checked here.
  let found = fs::symlink_metadata(folder)
    .map_err(|source| list_error(folder, source))?;
  if !found.is_dir() {
    return Err(FilesError::NotPlain {
      path: folder.to_owned(),
      needs: "folder",
    });
  }
  let mut files = Vec::new();
  walk(folder, Path::new(""), &mut files)?;
  files.sort();
  Ok(files)
}

fn walk(
  folder: &Path,
  relative: &Path,
  files: &mut Vec<PathBuf>,
) -> Result<(), FilesError> {
  let path = folder.join(relative);
  let failed = |source| list_error(&path, source);
  for entry in fs::read_dir(&path).map_err(failed)? {
    let entry = entry.map_err(failed)?;
    let kind = entry.file_type().map_err(failed)?;
    let relative = relative.join(entry.file_name());
    if kind.is_dir() {
      walk(folder, &relative, files)?;
    } else if kind.is_file() {
      files.push(relative);
    } else {
      return Err(FilesError::NotPlain {
        path: entry.path(),
        needs: "file or folder",
      });
    }
  }
  Ok(())
}

fn list_error(path: &Path, source: io::Error) -> FilesError {
  FilesError::List {
    path: path.to_owned(),
    source,
  }
}
