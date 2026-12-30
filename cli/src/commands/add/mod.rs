mod apply;
mod error;
mod gather;
mod plan;
mod summary;

use crate::utils::terminal::{progress::Progress, report};
use crate::utils::{interrupt, process::Runner};
use clap::Args;
use error::AddError;
use std::path::Path;

#[derive(Args)]
pub struct Options {
  /// Components to add, by name; with none, pick from a list
  #[arg(value_name = "COMPONENT")]
  names: Vec<String>,

  /// Replace files that you changed, or that add did not write
  #[arg(long)]
  overwrite: bool,
}

pub fn run(
  runner: &Runner,
  project: &Path,
  config_file: &Path,
  options: Options,
) -> Result<(), AddError> {
  interrupt::watch().map_err(AddError::Watch)?;
  add(runner, project, config_file, options).map_err(AddError::or_interrupted)
}

fn add(
  runner: &Runner,
  project: &Path,
  config_file: &Path,
  options: Options,
) -> Result<(), AddError> {
  let overwrite = options.overwrite;
  let progress = Progress::new(runner.debug());
  let (input, record) =
    gather::gather(runner, progress, project, config_file, options)?;
  let plan = plan::plan(runner, progress, project, &input, record, overwrite)?;
  // Read from the plan, which applying it uses up.
  let summary = summary::summary(project, &input, &plan);
  let format_command = &input.config.format_command;
  apply::apply(
    runner,
    progress,
    project,
    input.source.manager(),
    format_command,
    plan,
  )?;
  if let Some(summary) = summary {
    report::print(&summary);
  }
  Ok(())
}
