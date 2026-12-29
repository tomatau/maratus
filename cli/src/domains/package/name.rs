use super::PackageError;
use crate::config::Style;
use crate::domains::catalogue::package_segment;

#[derive(Clone, Copy, Eq, Ord, PartialEq, PartialOrd)]
pub enum Kind {
  Component,
  Lib,
}

#[derive(Clone, Eq, Ord, PartialEq, PartialOrd)]
pub struct PackageName {
  pub kind: Kind,
  pub name: String,
}

impl PackageName {
  /// The Maratus package that an npm name stands for, if it is one.
  pub(super) fn from_installed(
    installed: &str,
  ) -> Option<Result<Self, PackageError>> {
    let (kind, segment) =
      if let Some(name) = installed.strip_prefix("@maratus-registry/") {
        (Kind::Component, name)
      } else {
        (Kind::Lib, installed.strip_prefix("@maratus-lib/")?)
      };
    Some(if package_segment(segment) {
      Ok(Self {
        kind,
        name: segment.to_owned(),
      })
    } else {
      Err(PackageError::InvalidName(installed.to_owned()))
    })
  }

  pub fn installed_as(&self) -> String {
    let prefix = match self.kind {
      Kind::Component => "@maratus-registry",
      Kind::Lib => "@maratus-lib",
    };
    format!("{prefix}/{}", self.name)
  }

  pub fn imported_as(&self) -> String {
    match self.kind {
      Kind::Component => format!("@maratus-component/{}", self.name),
      Kind::Lib => self.installed_as(),
    }
  }

  pub fn source_folder(&self, style: Style) -> &'static str {
    match self.kind {
      Kind::Lib => "src",
      Kind::Component => match style {
        Style::CssFiles => "css-files",
        Style::CssModules => "css-modules",
        Style::TailwindCss => "tailwind-css",
      },
    }
  }
}
