mod write;

use super::{
  AddError,
  plan::{Install, Plan},
};
use crate::clients::package_manager;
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
    if let Some(install) = &plan.install {
      install_packages(runner, progress, project, install, snapshot)?;
    }
    write::write(runner, progress, project, format_command, plan, snapshot)
  })
  .map_err(|undone| AddError::undone(undone, project))
}

/// Runs before any file is written.
fn install_packages(
  runner: &Runner,
  progress: Progress,
  project: &Path,
  install: &Install,
  snapshot: &mut Snapshot,
) -> Result<(), AddError> {
  let _step = progress.step("Installing packages");
  for path in package_manager::editable_files(project)? {
    snapshot.keep(&path)?;
  }
  let Install {
    manager,
    first,
    rest,
  } = install;
  package_manager::install(*manager, runner, project, first, rest)?;
  Ok(())
}
