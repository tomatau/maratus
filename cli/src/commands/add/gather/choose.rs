//! Which components to add, out of those the manifest lists.

use super::{json::read_required, source::Source};
use crate::clients::package_manager;
use crate::commands::add::AddError;
use crate::domains::catalogue::{Catalogue, MANIFEST_PACKAGE};
use crate::utils::terminal::{
  self, progress::Progress, prompt, prompt::Question,
};
use crate::utils::{files, interrupt, process::Runner};
use std::path::Path;

const MANIFEST_ENTRY: &str = "dist/index.json";
const COMPONENTS: Question = Question {
  title: "Select components to add",
  hint: "type to filter, space to toggle, enter to confirm",
};

pub struct Chosen {
  /// Where the packages are to be installed.
  pub workspace: tempfile::TempDir,
  pub manifest: Catalogue,
  pub names: Vec<String>,
}

pub fn choose(
  runner: &Runner,
  progress: Progress,
  project: &Path,
  source: &Source,
  named: Vec<String>,
) -> Result<Chosen, AddError> {
  let mut workspace = new_workspace(project, source)?;
  let manifest = fetch_manifest(runner, progress, workspace.path(), source)?;
  let names = if named.is_empty() {
    // Not held over the prompt, where an interrupt ends the process at once.
    drop(workspace);
    let picked = pick(manifest.names())?;
    workspace = new_workspace(project, source)?;
    picked
  } else {
    named
  };
  Ok(Chosen {
    workspace,
    manifest,
    names,
  })
}

/// An empty folder for npm packages and codemod requests, removed when dropped.
fn new_workspace(
  project: &Path,
  source: &Source,
) -> Result<tempfile::TempDir, AddError> {
  let workspace = files::workspace(project)?;
  if let Some(manager) = source.manager() {
    package_manager::prepare(manager, workspace.path())?;
  }
  Ok(workspace)
}

fn fetch_manifest(
  runner: &Runner,
  progress: Progress,
  workspace: &Path,
  source: &Source,
) -> Result<Catalogue, AddError> {
  if let Some(manager) = source.manager() {
    let _step = progress.step("Fetching the component list");
    package_manager::install(
      manager,
      runner,
      workspace,
      MANIFEST_PACKAGE,
      &[],
    )?;
  }
  let path = source
    .folder(workspace)
    .join(source.package_path(runner, workspace, MANIFEST_PACKAGE)?)
    .join(MANIFEST_ENTRY);
  Ok(Catalogue::parse(&read_required(&source.built(path)?)?)?)
}

/// Asks which of the `available` components to add.
fn pick(available: Vec<String>) -> Result<Vec<String>, AddError> {
  if !terminal::is_interactive() {
    return Err(AddError::NoNames(available.join(", ")));
  }
  let picked = interrupt::ending_the_process(|| {
    prompt::multi_select(COMPONENTS, available)
  })??;
  if picked.is_empty() {
    return Err(AddError::NothingSelected);
  }
  Ok(picked)
}
