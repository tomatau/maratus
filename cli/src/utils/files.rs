#![expect(
  clippy::disallowed_methods,
  reason = "this is where the CLI touches files"
)]

use std::path::{Path, PathBuf};
use std::{fs, io};

#[derive(Debug, thiserror::Error)]
pub enum FilesError {
  #[error("cannot inspect {}: {source}", path.display())]
  Inspect { path: PathBuf, source: io::Error },
  #[error("cannot read {}: {source}", path.display())]
  Read { path: PathBuf, source: io::Error },
  #[error("cannot use a temporary folder: {0}")]
  Temp(io::Error),
  #[error("cannot copy through {}", .0.display())]
  UnsafePath(PathBuf),
  #[error("cannot list the folders in {}: {source}", path.display())]
  List { path: PathBuf, source: io::Error },
  #[error("cannot create the folder {}: {source}", path.display())]
  CreateFolder { path: PathBuf, source: io::Error },
  #[error("cannot write {}: {source}", path.display())]
  Write { path: PathBuf, source: io::Error },
}

pub fn exists(path: &Path) -> Result<bool, FilesError> {
  path.try_exists().map_err(|source| FilesError::Inspect {
    path: path.to_owned(),
    source,
  })
}

pub fn is_link(path: &Path) -> bool {
  fs::symlink_metadata(path).is_ok_and(|found| found.is_symlink())
}

/// The names of the folders directly inside `folder`, sorted. A missing folder
/// has none.
pub fn folders(folder: &Path) -> Result<Vec<String>, FilesError> {
  let failed = |source| FilesError::List {
    path: folder.to_owned(),
    source,
  };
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

pub fn workspace(project: &Path) -> Result<tempfile::TempDir, FilesError> {
  let temp = project.join(std::env::temp_dir());
  let temp_location = fs::canonicalize(&temp).map_err(FilesError::Temp)?;
  let project = fs::canonicalize(project).map_err(FilesError::Temp)?;
  if temp_location.starts_with(project) {
    return Err(FilesError::UnsafePath(temp));
  }
  tempfile::Builder::new()
    .prefix("maratus-")
    .tempdir_in(temp)
    .map_err(FilesError::Temp)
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

/// Returns regular files under a source folder, without following embedded
/// links.
pub fn tree(folder: &Path) -> Result<Vec<PathBuf>, FilesError> {
  fn walk(
    folder: &Path,
    relative: &Path,
    files: &mut Vec<PathBuf>,
  ) -> Result<(), FilesError> {
    let path = folder.join(relative);
    let failed = |source| FilesError::List {
      path: path.clone(),
      source,
    };
    for entry in fs::read_dir(&path).map_err(failed)? {
      let entry = entry.map_err(failed)?;
      let kind = entry.file_type().map_err(failed)?;
      let relative = relative.join(entry.file_name());
      if kind.is_dir() {
        walk(folder, &relative, files)?;
      } else if kind.is_file() {
        files.push(relative);
      } else {
        return Err(FilesError::UnsafePath(entry.path()));
      }
    }
    Ok(())
  }
  // `walk` checks only what is inside, so a linked `folder` is checked here.
  let found =
    fs::symlink_metadata(folder).map_err(|source| FilesError::List {
      path: folder.to_owned(),
      source,
    })?;
  if !found.is_dir() {
    return Err(FilesError::UnsafePath(folder.to_owned()));
  }
  let mut files = Vec::new();
  walk(folder, Path::new(""), &mut files)?;
  files.sort();
  Ok(files)
}

/// Refuses symlinks and wrong file types on a planned destination below its
/// base.
pub fn check_destination(base: &Path, path: &Path) -> Result<(), FilesError> {
  let relative = path
    .strip_prefix(base)
    .map_err(|_| FilesError::UnsafePath(path.into()))?;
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
    if (prefix == path && !found.is_file())
      || (prefix != path && !found.is_dir())
    {
      return Err(FilesError::UnsafePath(prefix));
    }
  }
  Ok(())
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
