//! The config, and the files that it places.

use crate::commands::add::AddError;
use crate::config::Config;
use crate::domains::{placement, record};
use crate::utils::{files, paths::clean};
use std::path::{Path, PathBuf};

pub struct Located {
  pub config: Config,
  pub config_file: PathBuf,
  pub config_folder: PathBuf,
  pub theme_file: PathBuf,
  pub record_file: PathBuf,
}

pub fn locate(project: &Path, config_file: &Path) -> Result<Located, AddError> {
  let config_file = clean(&project.join(config_file));
  let config_folder = config_file.parent().unwrap_or(project).to_owned();
  let text = files::read(&config_file)?
    .ok_or_else(|| AddError::MissingConfig(config_file.clone()))?;
  let config = Config::parse(&text)
    .map_err(|error| AddError::Config(config_file.clone(), error))?;
  Ok(Located {
    record_file: config_folder.join(record::FILE_NAME),
    theme_file: placement::theme_file(&config, &config_folder),
    config,
    config_file,
    config_folder,
  })
}
