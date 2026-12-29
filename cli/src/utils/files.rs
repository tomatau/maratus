#![expect(
    clippy::disallowed_methods,
    reason = "this is where the CLI touches files"
)]

use std::path::{Path, PathBuf};
use std::{fmt, fs, io};

#[derive(Debug)]
pub enum FilesError {
    Inspect { path: PathBuf, source: io::Error },
    CreateFolder { path: PathBuf, source: io::Error },
    Write { path: PathBuf, source: io::Error },
}

impl fmt::Display for FilesError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        let (operation, path, source) = match self {
            Self::Inspect { path, source } => ("inspect", path, source),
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
