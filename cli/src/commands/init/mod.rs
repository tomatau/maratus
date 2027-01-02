mod prompts;
mod summary;

use crate::config::{Layout, PACKAGE_MANAGERS, PackageManager, Style};
use crate::utils::files::{self, FilesError};
use crate::utils::process::Runner;
use crate::utils::terminal::{self, prompt::PromptError};
use clap::Args;
use clap::builder::NonEmptyStringValueParser;
use std::path::{Path, PathBuf};

/// Each option that a prompt chooses has a flag, which skips the prompt.
#[derive(Args)]
pub struct Options {
  /// Save without prompting, with defaults for what no flag sets
  #[arg(short, long)]
  yes: bool,

  /// Replace an existing config file
  #[arg(long)]
  overwrite: bool,

  /// Source directory, from the config file's folder [default: src]
  #[arg(
    long,
    value_name = "DIR",
    value_parser = NonEmptyStringValueParser::new()
  )]
  src_dir: Option<String>,

  /// Components directory, under source [default: components]
  #[arg(
    long,
    value_name = "DIR",
    value_parser = NonEmptyStringValueParser::new()
  )]
  components_dir: Option<String>,

  /// Lib directory, under source [default: lib]
  #[arg(
    long,
    value_name = "DIR",
    value_parser = NonEmptyStringValueParser::new()
  )]
  lib_dir: Option<String>,

  /// Theme directory, under source [default: styles]
  #[arg(
    long,
    value_name = "DIR",
    value_parser = NonEmptyStringValueParser::new()
  )]
  theme_dir: Option<String>,

  /// nested or flat [default: nested]
  #[arg(long)]
  layout: Option<Layout>,

  /// css-files, css-modules, or tailwind-css [default: css-files]
  #[arg(long)]
  style: Option<Style>,

  /// bun, deno, npm, pnpm, or yarn [default: from the lockfile here, or from
  /// what started the command]
  #[arg(long, value_name = "NAME")]
  package_manager: Option<PackageManager>,
}

#[derive(Debug, thiserror::Error)]
pub enum InitError {
  #[error("{} already exists; pass --overwrite to replace it", .0.display())]
  ConfigExists(PathBuf),
  #[error("{0}; no config was saved")]
  Prompt(#[from] PromptError),
  #[error("{0}; no config was saved")]
  Files(#[from] FilesError),
  #[error(
    "cannot tell which package manager to use; pass --package-manager with \
     {PACKAGE_MANAGERS}"
  )]
  NoPackageManager,
}

pub fn run(
  runner: &Runner,
  config_file: &Path,
  started_by: Option<PackageManager>,
  options: Options,
) -> Result<(), InitError> {
  if !options.overwrite && files::exists(config_file)? {
    return Err(InitError::ConfigExists(config_file.to_owned()));
  }
  let ask = !options.yes && terminal::is_interactive();
  let config =
    prompts::complete(runner, config_file, started_by, options, ask)?;
  let saved = config.to_json();
  files::write(config_file, &saved)?;
  summary::print(config_file, &saved);
  Ok(())
}
