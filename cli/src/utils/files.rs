#![expect(
    clippy::disallowed_methods,
    reason = "this is where the CLI touches files"
)]

use std::path::{Path, PathBuf};
use std::{fmt, fs, io};

#[derive(Debug)]
pub enum FilesError {
    Inspect { path: PathBuf, source: io::Error },
    List { path: PathBuf, source: io::Error },
    CreateFolder { path: PathBuf, source: io::Error },
    Write { path: PathBuf, source: io::Error },
}

impl fmt::Display for FilesError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        let (operation, path, source) = match self {
            Self::Inspect { path, source } => ("inspect", path, source),
            Self::List { path, source } => ("list the folders in", path, source),
            Self::CreateFolder { path, source } => ("create the folder", path, source),
            Self::Write { path, source } => ("write", path, source),
        };
        write!(formatter, "cannot {operation} {}: {source}", path.display())
    }
}

pub fn exists(path: &Path) -> Result<bool, FilesError> {
    path.try_exists().map_err(|source| FilesError::Inspect {
        path: path.to_owned(),
        source,
    })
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
        Err(error) if error.kind() == io::ErrorKind::NotFound => return Ok(Vec::new()),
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

/// Writes a file, and creates any folders it needs.
pub fn write(path: &Path, contents: &str) -> Result<(), FilesError> {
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
