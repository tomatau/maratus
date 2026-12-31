mod write;

use super::{AddError, plan::Plan};
use crate::clients::package_manager::{self, PackageManager};
use crate::utils::{
  files, paths,
  process::Runner,
  snapshot::{self, Snapshot},
  terminal::progress::Progress,
};
use std::path::Path;

/// Undoes every change to the project if any step fails.
pub fn apply(
  runner: &Runner,
  progress: Progress,
  project: &Path,
  manager: Option<PackageManager>,
  format_command: &str,
  plan: Plan,
) -> Result<(), AddError> {
  for (path, seen) in &plan.dependency_files {
    let current = files::read_bytes_if_present(path)?;
    if current.as_deref() != seen.as_deref().map(str::as_bytes) {
      return Err(AddError::Changed(paths::relative(path, project)));
    }
  }
  snapshot::restoring(|snapshot| {
    let packages = &plan.npm_packages;
    install(runner, progress, project, manager, packages, snapshot)?;
    write::write(runner, progress, project, format_command, plan, snapshot)
  })
  .map_err(|undone| AddError::undone(undone, project))
}

/// Runs before any file is written.
fn install(
  runner: &Runner,
  progress: Progress,
  project: &Path,
  manager: Option<PackageManager>,
  packages: &[String],
  snapshot: &mut Snapshot,
) -> Result<(), AddError> {
  let (Some(manager), Some((first, rest))) = (manager, packages.split_first())
  else {
    return Ok(());
  };
  let _step = progress.step("Installing packages");
  for path in package_manager::editable_files(project)? {
    snapshot.keep(&path)?;
  }
  manager.install(runner, project, first, rest)?;
  Ok(())
}
