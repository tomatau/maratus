//! Reads the installed packages: the chosen ones, and all that they depend on.

use super::json::read_json;
use crate::clients::package_manager::PackageManager;
use crate::commands::add::AddError;
use crate::config::Style;
use crate::domains::package::{Dependencies, Kind, PackageName, PackagePath};
use crate::utils::files;
use serde::Deserialize;
use std::collections::{BTreeSet, VecDeque};
use std::path::{Path, PathBuf};

pub struct FetchedPackage {
  pub name: PackageName,
  pub version: String,
  pub source: PathBuf,
  pub dependencies: Dependencies,
  pub theme_tokens: Vec<String>,
  pub files: Vec<(PackagePath, Vec<u8>)>,
}

#[derive(Deserialize)]
struct PackageJson {
  version: String,
  #[serde(flatten)]
  dependencies: Dependencies,
}

#[derive(Default, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Meta {
  theme_tokens: Vec<String>,
}

pub fn collect(
  folder: &Path,
  manager: PackageManager,
  style: Style,
  mut pending: VecDeque<PackageName>,
) -> Result<Vec<FetchedPackage>, AddError> {
  let mut seen = BTreeSet::new();
  let mut packages = Vec::new();
  while let Some(name) = pending.pop_front() {
    if !seen.insert(name.clone()) {
      continue;
    }
    let root = manager.package_path(folder, &name.installed_as())?;
    let (package, meta) = metadata(&folder.join(&root), name.kind)?;
    pending.extend(package.dependencies.internal()?);
    let source = root.join(name.source_folder(style));
    let files = source_files(&folder.join(&source))?;
    packages.push(FetchedPackage {
      name,
      version: package.version,
      source,
      dependencies: package.dependencies,
      theme_tokens: meta.theme_tokens,
      files,
    });
  }
  Ok(packages)
}

/// Only a component has a `meta.json`.
fn metadata(root: &Path, kind: Kind) -> Result<(PackageJson, Meta), AddError> {
  let package = read_json(&root.join("package.json"))?;
  let meta = match kind {
    Kind::Component => read_json(&root.join("meta.json"))?,
    Kind::Lib => Meta::default(),
  };
  Ok((package, meta))
}

/// Each file to copy, which leaves out tests.
fn source_files(
  folder: &Path,
) -> Result<Vec<(PackagePath, Vec<u8>)>, AddError> {
  let paths = files::tree(folder)?
    .into_iter()
    .map(PackagePath::new)
    .collect::<Result<Vec<_>, _>>()?;
  paths
    .into_iter()
    .filter(|path| !path.is_test())
    .map(|path| {
      let bytes = files::read_bytes(&folder.join(path.path()))?;
      Ok((path, bytes))
    })
    .collect()
}
