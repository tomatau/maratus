use super::{PackageError, PackageName};
use serde::Deserialize;
use std::collections::{BTreeMap, BTreeSet};

#[derive(Default, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Dependencies {
  dependencies: BTreeMap<String, String>,
  peer_dependencies: BTreeMap<String, String>,
  optional_dependencies: BTreeMap<String, String>,
}

impl Dependencies {
  pub fn internal(&self) -> Result<BTreeSet<PackageName>, PackageError> {
    self
      .dependencies
      .keys()
      .chain(self.optional_dependencies.keys())
      .filter_map(|name| PackageName::from_installed(name))
      .collect()
  }

  pub fn declares(&self, name: &str) -> bool {
    self.range(name).is_some()
  }

  /// A peer range is the one the package asks of the project, so it wins.
  pub fn range(&self, name: &str) -> Option<&str> {
    [
      &self.peer_dependencies,
      &self.dependencies,
      &self.optional_dependencies,
    ]
    .into_iter()
    .find_map(|ranges| ranges.get(name))
    .map(String::as_str)
  }
}

/// What the project's own `package.json` already has.
#[derive(Default, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct ProjectDependencies {
  dependencies: BTreeMap<String, String>,
  dev_dependencies: BTreeMap<String, String>,
  peer_dependencies: BTreeMap<String, String>,
  optional_dependencies: BTreeMap<String, String>,
}

impl ProjectDependencies {
  pub fn declares(&self, name: &str) -> bool {
    [
      &self.dependencies,
      &self.dev_dependencies,
      &self.peer_dependencies,
      &self.optional_dependencies,
    ]
    .into_iter()
    .any(|ranges| ranges.contains_key(name))
  }
}
