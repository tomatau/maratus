//! Which components to add, out of those the manifest lists.

use super::json::read_required;
use crate::clients::package_manager::PackageManager;
use crate::commands::add::AddError;
use crate::domains::catalogue::{Catalogue, MANIFEST_PACKAGE};
use crate::utils::terminal::{self, prompt};
use crate::utils::{files, interrupt, process::Runner};
use std::path::Path;

pub struct Chosen {
  /// Where the packages are to be installed.
  pub workspace: tempfile::TempDir,
  pub manifest: Catalogue,
  pub names: Vec<String>,
}

pub fn choose(
  runner: &Runner,
  project: &Path,
  manager: PackageManager,
  named: Vec<String>,
) -> Result<Chosen, AddError> {
  let mut workspace = new_workspace(project, manager)?;
  let manifest = fetch_manifest(runner, workspace.path(), manager)?;
  let names = if named.is_empty() {
    // Not held over the prompt, where an interrupt ends the process at once.
    drop(workspace);
    let picked = pick(manifest.names())?;
    workspace = new_workspace(project, manager)?;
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

/// An empty folder for `manager` to install into, removed when dropped.
fn new_workspace(
  project: &Path,
  manager: PackageManager,
) -> Result<tempfile::TempDir, AddError> {
  let workspace = files::workspace(project)?;
  manager.prepare(workspace.path())?;
  Ok(workspace)
}

fn fetch_manifest(
  runner: &Runner,
  folder: &Path,
  manager: PackageManager,
) -> Result<Catalogue, AddError> {
  manager.install(runner, folder, MANIFEST_PACKAGE, &[])?;
  let path = folder
    .join(manager.package_path(folder, MANIFEST_PACKAGE)?)
    .join("dist/index.json");
  Ok(Catalogue::parse(&read_required(&path)?)?)
}

/// Asks which of the `available` components to add.
fn pick(available: Vec<String>) -> Result<Vec<String>, AddError> {
  if !terminal::is_interactive() {
    return Err(AddError::NoNames(available.join(", ")));
  }
  let picked = interrupt::ending_the_process(|| {
    prompt::multi_select("Components to add", available)
  })??;
  if picked.is_empty() {
    return Err(AddError::NothingSelected);
  }
  Ok(picked)
}
