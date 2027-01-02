use super::plan;
use crate::clients::{codemods::CodemodError, package_manager::InstallError};
use crate::config::{ConfigError, PACKAGE_MANAGERS};
use crate::domains::{
  catalogue::CatalogueError, change::ChangeError, imports::ImportError,
  package::PackageError, placement::Collision, record::RecordError,
  theme::ThemeError,
};
use crate::utils::{
  files::FilesError,
  interrupt::{self, Interrupted},
  paths,
  snapshot::{SnapshotError, Undone},
  terminal::prompt::PromptError,
};
use std::io;
use std::path::{Path, PathBuf};

#[derive(Debug, thiserror::Error)]
pub enum AddError {
  #[error("no config at {}; run `maratus init` first", .0.display())]
  MissingConfig(PathBuf),
  #[error("{}: {}", .0.display(), .1)]
  Config(PathBuf, ConfigError),
  #[error(
    "{}: packageManager is required; set it to {PACKAGE_MANAGERS}",
    .0.display()
  )]
  NoPackageManager(PathBuf),
  #[error("name at least one component to add, from: {0}")]
  NoNames(String),
  #[error("no components were selected; nothing was added")]
  NothingSelected,
  #[error("{0}; nothing was added")]
  Prompt(#[from] PromptError),
  #[error("missing {}", .0.display())]
  MissingFile(PathBuf),
  #[error("missing {}; run `just build`", .0.display())]
  MissingBuild(PathBuf),
  #[error("{} needs workspaces.{}.path", .0.display(), .1)]
  MissingWorkspace(PathBuf, &'static str),
  #[error("repository does not contain package {0}")]
  MissingPackage(String),
  #[error("cannot read {}: {}", .0.display(), .1)]
  Json(PathBuf, serde_json::Error),
  #[error("cannot update {}: {}", .0.display(), .1)]
  Theme(PathBuf, ThemeError),
  #[error("cannot use {}: {}", .0.display(), .1)]
  Record(PathBuf, RecordError),
  #[error(
    "nothing was added, because these files were changed, or add did not \
     write them for this package:{0}\nUse --overwrite to replace them."
  )]
  Blocked(String),
  #[error("{} changed while add ran, so nothing was added", .0.display())]
  Changed(PathBuf),
  #[error(transparent)]
  Change(#[from] ChangeError),
  #[error("{0}\ncould not restore:{1}")]
  Unrestored(Box<AddError>, String),
  #[error(transparent)]
  Snapshot(#[from] SnapshotError),
  #[error("cannot watch for interrupts: {0}")]
  Watch(io::Error),
  #[error(transparent)]
  Stopped(#[from] Interrupted),
  #[error("interrupted; nothing was changed")]
  NothingChanged,
  #[error(transparent)]
  Files(#[from] FilesError),
  #[error(transparent)]
  Catalogue(#[from] CatalogueError),
  #[error(transparent)]
  Install(#[from] InstallError),
  #[error(transparent)]
  Package(#[from] PackageError),
  #[error(transparent)]
  Codemod(#[from] CodemodError),
  #[error(transparent)]
  Collision(#[from] Collision),
  #[error(transparent)]
  Import(#[from] ImportError),
  #[error(transparent)]
  Plan(#[from] plan::PlanError),
}

impl AddError {
  pub(super) fn blocked(paths: impl Iterator<Item = PathBuf>) -> Self {
    Self::Blocked(list(paths.map(|path| path.display().to_string())))
  }

  /// Whatever failed while an interrupt was pending, failed because of it.
  pub(super) fn or_interrupted(self) -> Self {
    match self {
      error if !interrupt::pending() => error,
      Self::Unrestored(_, left) => {
        Self::Unrestored(Box::new(Interrupted.into()), left)
      }
      _ => Self::NothingChanged,
    }
  }

  /// The first failure, and then each file that stayed changed.
  pub(super) fn undone(undone: Undone<Self>, project: &Path) -> Self {
    if undone.left.is_empty() {
      return undone.error;
    }
    let left = undone.left.iter().map(|(path, error)| {
      let path = paths::relative(path, project);
      format!("{}: {error}", path.display())
    });
    Self::Unrestored(Box::new(undone.error), list(left))
  }
}

/// One indented line for each.
fn list(lines: impl Iterator<Item = String>) -> String {
  lines.map(|line| format!("\n  {line}")).collect()
}
