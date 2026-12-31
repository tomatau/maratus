use super::PackageError;
use crate::config::Style;

pub const REGISTRY_SCOPE: &str = "@maratus-registry/";
pub const CODEMOD_SCOPE: &str = "@maratus-codemod/";
const LIB_SCOPE: &str = "@maratus-lib/";
const COMPONENT_SCOPE: &str = "@maratus-component/";
pub const SEGMENT_RULE: &str =
  "start with a lowercase ASCII letter or digit and use only those, '-' or '_'";

#[derive(Clone, Copy, Eq, Ord, PartialEq, PartialOrd)]
pub enum Kind {
  Component,
  Lib,
}

#[derive(Clone, Eq, Ord, PartialEq, PartialOrd)]
pub struct PackageName {
  kind: Kind,
  name: String,
}

impl PackageName {
  pub fn new(kind: Kind, name: &str) -> Option<Self> {
    package_segment(name).then(|| Self {
      kind,
      name: name.into(),
    })
  }

  pub fn kind(&self) -> Kind {
    self.kind
  }

  pub fn segment(&self) -> &str {
    &self.name
  }

  /// The Maratus package that an npm name stands for, if it is one.
  pub(super) fn from_installed(
    installed: &str,
    owner: &Self,
  ) -> Option<Result<Self, PackageError>> {
    let (kind, segment) =
      if let Some(name) = installed.strip_prefix(REGISTRY_SCOPE) {
        (Kind::Component, name)
      } else {
        (Kind::Lib, installed.strip_prefix(LIB_SCOPE)?)
      };
    Some(
      Self::new(kind, segment).ok_or_else(|| PackageError::InvalidName {
        name: installed.into(),
        package: owner.installed_as(),
      }),
    )
  }

  pub fn installed_as(&self) -> String {
    let prefix = match self.kind {
      Kind::Component => REGISTRY_SCOPE,
      Kind::Lib => LIB_SCOPE,
    };
    format!("{prefix}{}", self.name)
  }

  pub fn imported_as(&self) -> String {
    match self.kind {
      Kind::Component => format!("{COMPONENT_SCOPE}{}", self.name),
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

pub fn package_segment(name: &str) -> bool {
  name.starts_with(|c: char| c.is_ascii_lowercase() || c.is_ascii_digit())
    && name.bytes().all(|c| {
      c.is_ascii_lowercase() || c.is_ascii_digit() || b"-_".contains(&c)
    })
}
