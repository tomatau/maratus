use super::Placement;
use super::naming::renamed;
use crate::config::FileNaming;
use crate::domains::package::{PackageName, PackagePath};
use std::path::{Path, PathBuf};

pub struct ProjectPath(PathBuf);

impl ProjectPath {
  pub fn new(
    placement: &Placement<'_>,
    package: &PackageName,
    path: &PackagePath,
    kind: FileNaming,
  ) -> Self {
    Self(
      placement
        .destination(package)
        .join(renamed(package, path, kind)),
    )
  }

  pub fn path(&self) -> &Path {
    &self.0
  }
}
