mod distinct;
mod naming;
mod project_path;

pub use distinct::{Collision, check_distinct};
pub use project_path::ProjectPath;

use crate::config::{Config, FileNaming, Layout};
use crate::domains::package::{Kind, PackageName};
use crate::domains::theme;
use crate::utils::paths::clean;
use std::path::{Path, PathBuf};

pub struct Placement<'a> {
  config: &'a Config,
  pub components: PathBuf,
  pub libs: PathBuf,
}

impl<'a> Placement<'a> {
  pub fn new(config: &'a Config, config_folder: &Path) -> Self {
    let source = Path::new(&config.src_dir);
    let root = |path: &str| {
      let path = Path::new(path);
      let under_source = path.is_absolute() || path.starts_with(source);
      let base = if under_source {
        config_folder.to_owned()
      } else {
        config_folder.join(source)
      };
      clean(&base.join(path))
    };
    Self {
      config,
      components: root(&config.components_dir),
      libs: root(&config.lib_dir),
    }
  }

  pub fn package_root(&self, kind: Kind) -> &Path {
    match kind {
      Kind::Component => &self.components,
      Kind::Lib => &self.libs,
    }
  }

  pub fn destination(&self, package: &PackageName) -> PathBuf {
    let root = self.package_root(package.kind());
    match (package.kind(), self.config.layout.kind) {
      (Kind::Component, Layout::Flat) => root.to_owned(),
      (Kind::Component, Layout::Nested) | (Kind::Lib, _) => {
        root.join(package.segment())
      }
    }
  }

  pub fn label(&self, package: &PackageName) -> String {
    match (package.kind(), self.config.filenames.components) {
      (Kind::Component, FileNaming::MatchExport) => {
        naming::title_case(package.segment())
      }
      (Kind::Lib, _) | (_, FileNaming::KebabCase) => {
        package.segment().to_owned()
      }
    }
  }

  pub fn barrel(&self, kind: Kind) -> bool {
    self.config.layout.barrel
      && match (kind, self.config.layout.kind) {
        (Kind::Component, Layout::Flat) => false,
        (Kind::Lib, _) | (Kind::Component, Layout::Nested) => true,
      }
  }

  pub fn naming(&self, kind: Kind, exports_hook: bool) -> FileNaming {
    match kind {
      Kind::Component if exports_hook => self.config.filenames.hooks,
      Kind::Component => self.config.filenames.components,
      Kind::Lib => self.config.filenames.lib,
    }
  }
}

/// An absolute `themeDir` stands alone, and any other is under `srcDir`.
pub fn theme_file(config: &Config, config_folder: &Path) -> PathBuf {
  clean(
    &config_folder
      .join(&config.src_dir)
      .join(&config.theme_dir)
      .join(theme::FILE_NAME),
  )
}
