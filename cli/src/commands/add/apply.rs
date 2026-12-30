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
  manager: Option<PackageManager>,
  format_command: &str,
  plan: Plan,
) -> Result<(), AddError> {
  let installed = snapshot::restoring(|snapshot| {
    let installed =
      install(runner, project, manager, &plan.npm_packages, snapshot)?;
    write::write(runner, project, format_command, plan, snapshot)?;
    Ok(installed)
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
  manager: Option<PackageManager>,
  packages: &[String],
  snapshot: &mut Snapshot,
) -> Result<String, AddError> {
  let (Some(manager), Some((first, rest))) = (manager, packages.split_first())
  else {
    return Ok(String::new());
  };
  for path in package_manager::editable_files(project)? {
    snapshot.keep(&path)?;
  }
  manager.install(runner, project, first, rest)?;
  Ok(packages.join(", "))
}
