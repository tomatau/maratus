mod choices;
mod directories;

use super::{InitError, Options};
use crate::clients::package_manager;
use crate::config::{Config, PackageManager};
use crate::utils::process::Runner;
use std::path::Path;

/// Takes each option from its flag, else from a prompt when `ask`, else from
/// the default.
pub fn complete(
  runner: &Runner,
  config_file: &Path,
  started_by: Option<PackageManager>,
  mut options: Options,
  ask: bool,
) -> Result<Config, InitError> {
  // The config's directories are relative to its own folder.
  let root = match config_file.parent() {
    Some(folder) if !folder.as_os_str().is_empty() => folder,
    _ => Path::new("."),
  };
  let mut config = Config::default();
  directories::complete(runner, root, &mut options, ask, &mut config)?;
  config.layout.kind =
    choices::layout(options.layout, config.layout.kind, ask)?;
  config.style = choices::style(options.style, config.style, ask)?;
  config.package_manager = Some(match options.package_manager {
    Some(flag) => flag,
    None => choices::package_manager(
      package_manager::detect(runner, Path::new("."), started_by)?,
      ask,
    )?,
  });
  Ok(config)
}
