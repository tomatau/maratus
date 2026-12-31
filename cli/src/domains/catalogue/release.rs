use super::CatalogueError;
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
