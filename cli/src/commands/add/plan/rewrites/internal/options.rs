//! Where the codemod finds each imported package.

use super::super::{relative_to, wire};
use crate::clients::codemods::PackageOption;
use crate::commands::add::{AddError, gather::Input};
use crate::config::{FileNames, FileNaming};
use crate::domains::{
  package::{Kind, PackageName},
  placement::Placement,
};
use std::collections::{BTreeMap, BTreeSet};
use std::path::Path;

pub fn packages(
  input: &Input,
  placement: &Placement<'_>,
  used: &BTreeSet<PackageName>,
  anchor: &Path,
) -> Result<Vec<PackageOption>, AddError> {
  let mut packages = Vec::new();
  for package in input
    .packages
    .iter()
    .filter(|package| used.contains(&package.name))
  {
    let name = &package.name;
    packages.push(PackageOption {
      package_name: name.segment().to_owned(),
      import_package_name: (name.kind() == Kind::Component)
        .then(|| name.imported_as()),
      source_dir: wire(&package.source)?,
      destination_dir: relative_to(&placement.destination(name), anchor)?,
      barrel: placement.barrel(name.kind()),
      file_names: file_names(name.kind(), &input.config.filenames),
    });
  }
  Ok(packages)
}

fn file_names(
  kind: Kind,
  filenames: &FileNames,
) -> BTreeMap<&'static str, FileNaming> {
  match kind {
    Kind::Component => BTreeMap::from([
      ("components", filenames.components),
      ("hooks", filenames.hooks),
    ]),
    Kind::Lib => BTreeMap::from([("lib", filenames.lib)]),
  }
}
