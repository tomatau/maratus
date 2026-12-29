mod edits;
mod install;

pub use edits::editable_files;
pub use install::InstallError;

use crate::utils::files::{self, FilesError};
use std::path::{Path, PathBuf};

#[derive(Clone, Copy)]
pub enum PackageManager {
  Bun,
  Pnpm,
  Npm,
  Yarn,
  Deno,
}

impl PackageManager {
  pub fn detect(project: &Path) -> Result<Self, FilesError> {
    for (lockfile, manager) in [
      ("bun.lock", Self::Bun),
      ("bun.lockb", Self::Bun),
      ("pnpm-lock.yaml", Self::Pnpm),
      ("package-lock.json", Self::Npm),
      ("yarn.lock", Self::Yarn),
      ("deno.lock", Self::Deno),
    ] {
      if files::exists(&project.join(lockfile))? {
        return Ok(manager);
      }
    }
    Ok(Self::Npm)
  }

  pub fn prepare(self, folder: &Path) -> Result<(), FilesError> {
    files::write(&folder.join("package.json"), "{\"private\":true}\n")?;
    if let Self::Yarn = self {
      files::write(&folder.join("yarn.lock"), "")?;
      files::write(&folder.join(".yarnrc.yml"), "nodeLinker: node-modules\n")?;
    }
    Ok(())
  }

  pub fn package_path(
    self,
    folder: &Path,
    package: &str,
  ) -> Result<PathBuf, FilesError> {
    let path = Path::new("node_modules").join(package);
    let hoisted = match self {
      Self::Pnpm => Some("node_modules/.pnpm"),
      Self::Deno => Some("node_modules/.deno"),
      Self::Bun | Self::Npm | Self::Yarn => None,
    };
    if let Some(hoisted) = hoisted
      && !files::exists(&folder.join(&path))?
    {
      return Ok(Path::new(hoisted).join(path));
    }
    Ok(path)
  }
}
