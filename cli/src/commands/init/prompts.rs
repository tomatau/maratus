mod choices;
mod directories;

use super::{InitError, Options};
use crate::config::Config;
use crate::utils::process::Runner;
use std::path::Path;

/// Takes each option from its flag, else from a prompt when `ask`, else from
/// the default.
pub fn complete(
  runner: &Runner,
  config_file: &Path,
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
  Ok(config)
}
