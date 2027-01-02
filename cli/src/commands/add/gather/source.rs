//! Where add reads packages and whether it installs them.

use super::located::Located;
use super::repository::Repository;
use crate::clients::package_manager;
use crate::commands::add::AddError;
use crate::config::PackageManager;
use crate::utils::{files, process::Runner};
use std::path::{Path, PathBuf};

pub enum Source {
  Npm(PackageManager),
  Repository(Repository),
}

impl Source {
  /// The repository, which needs no package manager, else npm.
  pub fn choose(project: &Path, located: &Located) -> Result<Self, AddError> {
    if let Some(repo) = Repository::detect(project)? {
      return Ok(Self::Repository(repo));
    }
    let manager = located.config.package_manager;
    manager
      .map(Self::Npm)
      .ok_or_else(|| AddError::NoPackageManager(located.config_file.clone()))
  }

  pub fn manager(&self) -> Option<PackageManager> {
    match self {
      Self::Npm(manager) => Some(*manager),
      Self::Repository(_) => None,
    }
  }

  pub fn folder<'a>(&'a self, workspace: &'a Path) -> &'a Path {
    match self {
      Self::Npm(_) => workspace,
      Self::Repository(repo) => &repo.folder,
    }
  }

  pub fn package_path(
    &self,
    runner: &Runner,
    workspace: &Path,
    name: &str,
  ) -> Result<PathBuf, AddError> {
    match self {
      Self::Npm(manager) => Ok(package_manager::package_path(
        *manager, runner, workspace, name,
      )?),
      Self::Repository(repo) => repo.package_path(name),
    }
  }

  /// Fails with how to build `path`, which the repository does not track.
  pub fn built(&self, path: PathBuf) -> Result<PathBuf, AddError> {
    if let Self::Repository(_) = self
      && !files::exists(&path)?
    {
      return Err(AddError::MissingBuild(path));
    }
    Ok(path)
  }
}
