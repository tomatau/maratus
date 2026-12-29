//! Each package's files, each at its place in the project.

use super::PlanError;
use crate::commands::add::{
  AddError,
  gather::{FetchedPackage, Input},
};
use crate::config::FileNaming;
use crate::domains::{
  change::Planned,
  imports,
  package::{PackageName, PackagePath},
  placement::{self, Placement, ProjectPath},
};
use crate::utils::files;
use std::collections::BTreeMap;

pub type Staged<'a> = BTreeMap<PackageName, Vec<StagedFile<'a>>>;

pub struct StagedFile<'a> {
  pub source: &'a PackagePath,
  pub destination: ProjectPath,
  pub naming: FileNaming,
  pub has_relative_import: bool,
  pub body: Body,
}

pub enum Body {
  Script(String),
  Asset(Vec<u8>),
}

impl StagedFile<'_> {
  pub fn script(&self) -> Option<&str> {
    match &self.body {
      Body::Script(text) => Some(text),
      Body::Asset(_) => None,
    }
  }
}

/// Fails unless every file can be written where it belongs.
pub fn stage<'a>(
  input: &'a Input,
  placement: &Placement<'_>,
) -> Result<Staged<'a>, AddError> {
  files::check_destination(&input.config_folder, &input.record_file)?;
  let mut staged = BTreeMap::new();
  for package in &input.packages {
    let entries = stage_package(placement, package)?;
    for file in &entries {
      let root = placement.package_root(package.name.kind);
      files::check_destination(root, file.destination.path())?;
    }
    staged.insert(package.name.clone(), entries);
  }
  placement::check_distinct(
    staged
      .values()
      .flatten()
      .map(|file| file.destination.path()),
  )?;
  Ok(staged)
}

/// The files to settle, each with what the project holds in its place.
pub fn planned(staged: Staged<'_>) -> Result<Vec<Planned>, AddError> {
  staged
    .into_iter()
    .flat_map(|(name, files)| {
      let package = name.installed_as();
      files.into_iter().map(move |file| (package.clone(), file))
    })
    .map(|(package, file)| {
      let incoming = match file.body {
        Body::Script(text) => text.into_bytes(),
        Body::Asset(bytes) => bytes,
      };
      let on_disk = files::read_bytes_if_present(file.destination.path())?;
      Ok(Planned {
        path: file.destination,
        package,
        incoming,
        on_disk,
      })
    })
    .collect()
}

fn stage_package<'a>(
  placement: &Placement<'_>,
  package: &'a FetchedPackage,
) -> Result<Vec<StagedFile<'a>>, PlanError> {
  package
    .files
    .iter()
    .filter(|(path, _)| {
      placement.barrel(package.name.kind) || !path.is_barrel()
    })
    .map(|(path, bytes)| stage_file(placement, package, path, bytes))
    .collect()
}

fn stage_file<'a>(
  placement: &Placement<'_>,
  package: &FetchedPackage,
  path: &'a PackagePath,
  bytes: &[u8],
) -> Result<StagedFile<'a>, PlanError> {
  let (body, exports_hook, has_relative_import) =
    if imports::is_source(path.path()) {
      let text = std::str::from_utf8(bytes).map_err(|error| {
        PlanError::SourceText(package.source.join(path.path()), error)
      })?;
      let source = imports::inspect(text);
      let has_relative =
        source.imports.iter().any(|name| imports::is_relative(name));
      (
        Body::Script(text.to_owned()),
        source.exports_hook,
        has_relative,
      )
    } else {
      (Body::Asset(bytes.to_vec()), false, false)
    };
  let naming = placement.naming(package.name.kind, exports_hook);
  Ok(StagedFile {
    source: path,
    destination: ProjectPath::new(placement, &package.name, path, naming),
    naming,
    has_relative_import,
    body,
  })
}
