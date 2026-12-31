mod release;

pub use release::{Codemod, Release};

use crate::domains::package::{
  CODEMOD_SCOPE, Kind, PackageName, REGISTRY_SCOPE, SEGMENT_RULE,
  package_segment,
};
use serde::Deserialize;
use std::collections::{BTreeMap, BTreeSet};

const SUPPORTED_VERSION: u32 = 1;
pub const MANIFEST_PACKAGE: &str = "@maratus/manifest";

#[derive(Deserialize)]
pub struct Catalogue {
  components: BTreeMap<String, Release>,
  codemods: BTreeMap<String, Codemod>,
}

#[derive(Debug, thiserror::Error)]
pub enum CatalogueError {
  #[error("cannot read Maratus manifest: {0}")]
  Read(serde_json::Error),
  #[error(
    "manifest version {0} is newer than this CLI supports; \
     update @maratus/cli to the latest version"
  )]
  NewVersion(u32),
  #[error("unknown component '{0}'")]
  UnknownComponent(String),
  #[error("manifest does not list the {0} codemod")]
  MissingCodemod(&'static str),
  #[error(
    "invalid package '{package}' in {MANIFEST_PACKAGE}: expected \
     {REGISTRY_SCOPE}{component}, whose name must {SEGMENT_RULE}"
  )]
  InvalidComponentRelease { package: String, component: String },
  #[error(
    "invalid codemod package '{0}' in {MANIFEST_PACKAGE}: use the \
     {CODEMOD_SCOPE} scope; the name must {SEGMENT_RULE}"
  )]
  InvalidCodemodName(String),
  #[error(
    "invalid version '{version}' for {package} in {MANIFEST_PACKAGE}: start \
     with an ASCII digit and use only ASCII letters, digits, '.', '-' or '+'"
  )]
  InvalidReleaseVersion { package: String, version: String },
}

impl Catalogue {
  pub fn parse(text: &str) -> Result<Self, CatalogueError> {
    #[derive(Deserialize)]
    struct Version {
      version: u32,
    }
    let version: Version =
      serde_json::from_str(text).map_err(CatalogueError::Read)?;
    if version.version > SUPPORTED_VERSION {
      return Err(CatalogueError::NewVersion(version.version));
    }
    serde_json::from_str(text).map_err(CatalogueError::Read)
  }

  pub fn components(
    &self,
    names: &[String],
  ) -> Result<Vec<(PackageName, &Release)>, CatalogueError> {
    names
      .iter()
      .collect::<BTreeSet<_>>()
      .into_iter()
      .map(|name| {
        let release = self
          .components
          .get(name)
          .ok_or_else(|| CatalogueError::UnknownComponent(name.clone()))?;
        let name = release
          .package
          .strip_prefix(REGISTRY_SCOPE)
          .filter(|segment| *segment == name)
          .and_then(|segment| PackageName::new(Kind::Component, segment))
          .ok_or_else(|| CatalogueError::InvalidComponentRelease {
            package: release.package.clone(),
            component: name.clone(),
          })?;
        Ok((name, release))
      })
      .collect()
  }

  pub fn names(&self) -> Vec<String> {
    self.components.keys().cloned().collect()
  }

  pub fn codemod(
    &self,
    name: &'static str,
  ) -> Result<&Codemod, CatalogueError> {
    let codemod = self
      .codemods
      .get(name)
      .ok_or(CatalogueError::MissingCodemod(name))?;
    let package = &codemod.release.package;
    if !package
      .strip_prefix(CODEMOD_SCOPE)
      .is_some_and(package_segment)
    {
      return Err(CatalogueError::InvalidCodemodName(package.clone()));
    }
    Ok(codemod)
  }
}
