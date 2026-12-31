//! Reads the installed packages: the chosen ones, and all that they depend on.

use super::{json::read_json, source::Source};
use crate::commands::add::AddError;
use crate::config::Style;
use crate::domains::package::{Dependencies, Kind, PackageName, PackagePath};
use crate::utils::{files, process::Runner};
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
  runner: &Runner,
  workspace: &Path,
  source: &Source,
  style: Style,
  mut pending: VecDeque<PackageName>,
) -> Result<Vec<FetchedPackage>, AddError> {
  let folder = source.folder(workspace);
  let mut seen = BTreeSet::new();
  let mut packages = Vec::new();
  while let Some(name) = pending.pop_front() {
    if !seen.insert(name.clone()) {
      continue;
    }
    let root = source.package_path(runner, workspace, &name.installed_as())?;
    let (package, meta) = metadata(&folder.join(&root), name.kind(), source)?;
    pending.extend(package.dependencies.internal(&name)?);
    let source_dir = root.join(name.source_folder(style));
    let path = folder.join(&source_dir);
    let path = match name.kind() {
      Kind::Component => source.built(path)?,
      Kind::Lib => path,
    };
    let files = source_files(&name, &path)?;
    packages.push(FetchedPackage {
      name,
      version: package.version,
      source: source_dir,
      dependencies: package.dependencies,
      theme_tokens: meta.theme_tokens,
      files,
    });
  }
  Ok(packages)
}

/// Only a component has a `meta.json`.
fn metadata(
  root: &Path,
  kind: Kind,
  source: &Source,
) -> Result<(PackageJson, Meta), AddError> {
  let package = read_json(&root.join("package.json"))?;
  let meta = match kind {
    Kind::Component => read_json(&source.built(root.join("meta.json"))?)?,
    Kind::Lib => Meta::default(),
  };
  Ok((package, meta))
}

/// Each file to copy, which leaves out tests.
fn source_files(
  package: &PackageName,
  folder: &Path,
) -> Result<Vec<(PackagePath, Vec<u8>)>, AddError> {
  let paths = files::tree(folder)?
    .into_iter()
    .map(|path| PackagePath::new(package, path))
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
