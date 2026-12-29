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
    let name = self
      .package
      .strip_prefix("@maratus-registry/")
      .or_else(|| self.package.strip_prefix("@maratus-codemod/"));
    if name.is_some_and(package_segment)
      && self.version.starts_with(|c: char| c.is_ascii_digit())
      && self
        .version
        .bytes()
        .all(|c| c.is_ascii_alphanumeric() || b".-+".contains(&c))
    {
      Ok(format!("{}@{}", self.package, self.version))
    } else {
      Err(CatalogueError::InvalidRelease(self.package.clone()))
    }
  }
}

pub fn package_segment(name: &str) -> bool {
  name.starts_with(|c: char| c.is_ascii_lowercase() || c.is_ascii_digit())
    && name.bytes().all(|c| {
      c.is_ascii_lowercase() || c.is_ascii_digit() || b"-_".contains(&c)
    })
}
