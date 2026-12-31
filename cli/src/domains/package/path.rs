use super::{PackageError, PackageName};
use std::path::{Component, Path, PathBuf};

#[derive(Clone, Eq, Ord, PartialEq, PartialOrd)]
pub struct PackagePath(PathBuf);

impl PackagePath {
  pub fn new(
    package: &PackageName,
    path: PathBuf,
  ) -> Result<Self, PackageError> {
    if !path.as_os_str().is_empty() && path.components().all(safe) {
      Ok(Self(path))
    } else {
      Err(PackageError::InvalidPath {
        path,
        package: package.installed_as(),
      })
    }
  }

  pub fn path(&self) -> &Path {
    &self.0
  }

  pub fn is_test(&self) -> bool {
    let name = self.0.file_name().unwrap_or_default().to_string_lossy();
    name
      .split('.')
      .skip(1)
      .any(|part| matches!(part, "test" | "test-d" | "spec" | "cy"))
  }

  pub fn is_barrel(&self) -> bool {
    self
      .0
      .file_name()
      .and_then(|name| name.to_str())
      .is_some_and(|name| matches!(name, "index.ts" | "index.tsx"))
  }
}

fn safe(part: Component<'_>) -> bool {
  let Component::Normal(name) = part else {
    return false;
  };
  // A leading `-` would reach the formatter as a flag.
  name
    .to_str()
    .is_some_and(|name| !name.starts_with('-') && !name.contains(['\\', ':']))
}
