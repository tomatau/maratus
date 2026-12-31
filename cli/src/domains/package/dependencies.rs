use super::{PackageError, PackageName, jsonc};
use serde::Deserialize;
use serde::de::IgnoredAny;
use std::collections::{BTreeMap, BTreeSet};

#[derive(Default, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Dependencies {
  dependencies: BTreeMap<String, String>,
  peer_dependencies: BTreeMap<String, String>,
  optional_dependencies: BTreeMap<String, String>,
}

impl Dependencies {
  pub fn internal(
    &self,
    owner: &PackageName,
  ) -> Result<BTreeSet<PackageName>, PackageError> {
    self
      .dependencies
      .keys()
      .chain(self.optional_dependencies.keys())
      .filter_map(|name| PackageName::from_installed(name, owner))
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

/// What the project already declares.
#[derive(Default, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct ProjectDependencies {
  dependencies: BTreeMap<String, String>,
  dev_dependencies: BTreeMap<String, String>,
  peer_dependencies: BTreeMap<String, String>,
  optional_dependencies: BTreeMap<String, String>,
  /// What a Deno project's config imports.
  #[serde(skip)]
  imports: BTreeSet<String>,
}

#[derive(Default, Deserialize)]
#[serde(default)]
struct DenoConfig {
  imports: BTreeMap<String, IgnoredAny>,
}

impl ProjectDependencies {
  /// Adds what `deno.json` declares, which is where `deno add` writes in a
  /// project without a `package.json`.
  pub fn declare_imports(&mut self, config: &str) -> serde_json::Result<()> {
    let config: DenoConfig = serde_json::from_str(&jsonc::plain_json(config))?;
    self.imports = config.imports.into_keys().collect();
    Ok(())
  }

  pub fn declares(&self, name: &str) -> bool {
    [
      &self.dependencies,
      &self.dev_dependencies,
      &self.peer_dependencies,
      &self.optional_dependencies,
    ]
    .into_iter()
    .any(|ranges| ranges.contains_key(name))
      || self.imports.contains(name)
  }
}
