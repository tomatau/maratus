mod npm;
mod rewrites;
mod settle;
mod stage;
mod theme;

pub use theme::Theme;

use super::{
  AddError,
  gather::{DependencyFiles, Input},
};
use crate::domains::{change::Change, placement::Placement, record::Record};
use crate::utils::{process::Runner, terminal::progress::Progress};
use std::path::{Path, PathBuf};

pub struct Plan {
  pub change: Change,
  pub dependency_files: DependencyFiles,
  pub record_file: PathBuf,
  /// `name@range` for each npm package the project does not declare.
  pub npm_packages: Vec<String>,
  /// What `record_file` held when the record was read.
  pub record_seen: Option<String>,
  /// The theme file, when it changes.
  pub theme: Option<Theme>,
}

pub fn plan(
  runner: &Runner,
  progress: Progress,
  project: &Path,
  input: &Input,
  record: Record,
  overwrite: bool,
) -> Result<Plan, AddError> {
  let theme = theme::theme(input)?;
  let placement = Placement::new(&input.config, &input.config_folder);
  let mut staged = stage::stage(input, &placement)?;
  {
    let _step = progress.step("Rewriting imports");
    rewrites::rewrite(runner, project, input, &placement, &mut staged)?;
  }
  let npm_packages = npm::packages(input, &staged)?;
  let change = settle::settle(project, input, record, staged, overwrite)?;
  Ok(Plan {
    change,
    dependency_files: input.current.dependency_files.clone(),
    record_file: input.record_file.clone(),
    record_seen: input.current.record_text.clone(),
    npm_packages,
    theme,
  })
}

#[derive(Debug, thiserror::Error)]
pub enum PlanError {
  #[error("cannot read source file {}: {}", .0.display(), .1)]
  SourceText(PathBuf, std::str::Utf8Error),
  #[error("cannot express {} as a relative codemod path", .0.display())]
  WirePath(PathBuf),
}
