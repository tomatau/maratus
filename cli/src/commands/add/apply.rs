mod write;

use super::{AddError, plan::Plan};
use crate::clients::package_manager::{self, PackageManager};
use crate::utils::{
  process::Runner,
  snapshot::{self, Snapshot},
};
use std::path::Path;

/// Undoes every change to the project if any step fails.
pub fn apply(
  runner: &Runner,
  project: &Path,
  manager: PackageManager,
  format_command: &str,
  plan: Plan,
) -> Result<(), AddError> {
  let installed = plan.npm_packages.join(", ");
  snapshot::restoring(|snapshot| {
    install(runner, project, manager, &plan.npm_packages, snapshot)?;
    write::write(runner, project, format_command, plan, snapshot)
  })
  .map_err(|undone| AddError::undone(undone, project))?;
  if !installed.is_empty() {
    println!("Installed {installed}");
  }
  Ok(())
}

/// Runs before any file is written.
fn install(
  runner: &Runner,
  project: &Path,
  manager: PackageManager,
  packages: &[String],
  snapshot: &mut Snapshot,
) -> Result<(), AddError> {
  let Some((first, rest)) = packages.split_first() else {
    return Ok(());
  };
  for path in package_manager::editable_files(project)? {
    snapshot.keep(&path)?;
  }
  manager.install(runner, project, first, rest)?;
  Ok(())
}
