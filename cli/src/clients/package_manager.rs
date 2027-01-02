mod edits;
mod install;

pub use edits::editable_files;
pub use install::{InstallError, install};

use crate::config::PackageManager;
use crate::utils::files::{self, FilesError};
use crate::utils::process::Runner;
use std::path::{Path, PathBuf};

/// Package managers describe themselves here to what they run.
pub const USER_AGENT_VARIABLE: &str = "npm_config_user_agent";

/// The one whose lockfile the folder holds, else the one that started the
/// command.
pub fn detect(
  runner: &Runner,
  folder: &Path,
  started_by: Option<PackageManager>,
) -> Result<Option<PackageManager>, FilesError> {
  if let Some(manager) = from_lockfile(folder)? {
    return Ok(Some(manager));
  }
  if let Some(manager) = started_by {
    runner.fallback(&format!(
      "choosing {}, which started the command, because this folder has \
       no lockfile",
      manager.name()
    ));
  }
  Ok(started_by)
}

fn from_lockfile(folder: &Path) -> Result<Option<PackageManager>, FilesError> {
  for (lockfile, manager) in [
    ("bun.lock", PackageManager::Bun),
    ("bun.lockb", PackageManager::Bun),
    ("pnpm-lock.yaml", PackageManager::Pnpm),
    ("package-lock.json", PackageManager::Npm),
    ("yarn.lock", PackageManager::Yarn),
    ("deno.lock", PackageManager::Deno),
  ] {
    if files::exists(&folder.join(lockfile))? {
      return Ok(Some(manager));
    }
  }
  Ok(None)
}

/// The one that describes itself as `agent`, such as `pnpm/10.1.0 npm/?`.
pub fn from_user_agent(agent: &str) -> Option<PackageManager> {
  agent.split('/').next()?.parse().ok()
}

/// Makes `folder` a project that it can install into.
pub fn prepare(
  manager: PackageManager,
  folder: &Path,
) -> Result<(), FilesError> {
  files::write(&folder.join("package.json"), "{\"private\":true}\n")?;
  if let PackageManager::Yarn = manager {
    files::write(&folder.join("yarn.lock"), "")?;
    files::write(&folder.join(".yarnrc.yml"), "nodeLinker: node-modules\n")?;
  }
  Ok(())
}

/// Where in `folder` it puts a package.
pub fn package_path(
  manager: PackageManager,
  runner: &Runner,
  folder: &Path,
  package: &str,
) -> Result<PathBuf, FilesError> {
  let path = Path::new("node_modules").join(package);
  let hoisted = match manager {
    PackageManager::Pnpm => Some("node_modules/.pnpm"),
    PackageManager::Deno => Some("node_modules/.deno"),
    PackageManager::Bun | PackageManager::Npm | PackageManager::Yarn => None,
  };
  if let Some(hoisted) = hoisted
    && !files::exists(&folder.join(&path))?
  {
    runner.fallback(&format!(
      "reading {package} from {hoisted}, because it is not in node_modules"
    ));
    return Ok(Path::new(hoisted).join(path));
  }
  Ok(path)
}
