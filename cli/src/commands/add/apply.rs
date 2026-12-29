use super::{AddError, plan::Plan};
use crate::clients::package_manager::PackageManager;
use crate::utils::{files, process::Runner};
use std::path::Path;

/// Installs before it writes, so a failed install writes nothing.
pub fn apply(
    runner: &Runner,
    project: &Path,
    manager: PackageManager,
    plan: Plan,
) -> Result<(), AddError> {
    if let Some((first, rest)) = plan.npm_packages.split_first() {
        manager.install(runner, project, first, rest)?;
        println!("Installed {}", plan.npm_packages.join(", "));
    }
    for (path, contents) in plan.files {
        files::write(path.path(), contents)?;
    }
    if let Some((path, text)) = plan.theme {
        files::write(&path, text)?;
    }
    Ok(())
}
