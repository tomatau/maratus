use crate::config::Config;
use crate::utils::files::{self, FilesError};
use crate::utils::terminal;
use std::fmt;
use std::path::{Path, PathBuf};

#[derive(Debug)]
pub enum InitError {
    ConfigExists(PathBuf),
    PromptsUnavailable,
    Files(FilesError),
}

impl fmt::Display for InitError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::ConfigExists(path) => write!(
                formatter,
                "{} already exists; pass --overwrite to replace it",
                path.display()
            ),
            Self::PromptsUnavailable => formatter
                .write_str("init cannot ask questions yet; pass --yes to save the default config"),
            Self::Files(error) => write!(formatter, "could not save the config: {error}"),
        }
    }
}

impl From<FilesError> for InitError {
    fn from(error: FilesError) -> Self {
        Self::Files(error)
    }
}

pub fn run(config_file: &Path, yes: bool, overwrite: bool) -> Result<(), InitError> {
    if !overwrite && files::exists(config_file)? {
        return Err(InitError::ConfigExists(config_file.to_owned()));
    }
    if !yes && terminal::is_interactive() {
        return Err(InitError::PromptsUnavailable);
    }
    files::write(config_file, &Config::default().to_json())?;
    Ok(())
}
