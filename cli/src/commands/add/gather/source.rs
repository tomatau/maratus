//! Where add reads packages and whether it installs them.

use super::repository::Repository;
use crate::clients::package_manager::PackageManager;
use crate::commands::add::AddError;
use crate::utils::{files, process::Runner};
use std::path::{Path, PathBuf};

pub enum Source {
  Npm(PackageManager),
  Repository(Repository),
}

impl Source {
  pub fn detect(runner: &Runner, project: &Path) -> Result<Self, AddError> {
    Ok(match Repository::detect(project)? {
      Some(repo) => Self::Repository(repo),
      None => Self::Npm(PackageManager::detect(runner, project)?),
    })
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
      Self::Npm(manager) => Ok(manager.package_path(runner, workspace, name)?),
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
