use super::CatalogueError;
use crate::domains::package::{CODEMOD_SCOPE, REGISTRY_SCOPE, package_segment};
use serde::Deserialize;

#[derive(Clone, Deserialize)]
pub struct Release {
  pub package: String,
  version: String,
}

#[derive(Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Codemod {
  #[serde(flatten)]
  pub release: Release,
  pub export_name: String,
}

impl Release {
  pub fn spec(&self) -> Result<String, CatalogueError> {
    let name = self
      .package
      .strip_prefix(REGISTRY_SCOPE)
      .or_else(|| self.package.strip_prefix(CODEMOD_SCOPE));
    if !name.is_some_and(package_segment) {
      return Err(CatalogueError::InvalidReleaseName(self.package.clone()));
    }
    if self.version.starts_with(|c: char| c.is_ascii_digit())
      && self
        .version
        .bytes()
        .all(|c| c.is_ascii_alphanumeric() || b".-+".contains(&c))
    {
      Ok(format!("{}@{}", self.package, self.version))
    } else {
      Err(CatalogueError::InvalidReleaseVersion {
        package: self.package.clone(),
        version: self.version.clone(),
      })
    }
  }
}
