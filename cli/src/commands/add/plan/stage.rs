//! Each package's files, each at its place in the project.

use super::PlanError;
use crate::commands::add::{
  AddError,
  gather::{FetchedPackage, Input},
};
use crate::config::FileNaming;
use crate::domains::{
  imports,
  package::PackagePath,
  placement::{self, Placement, ProjectPath},
};
use crate::utils::files;

pub struct StagedPackage<'a> {
  pub package: &'a FetchedPackage,
  pub files: Vec<StagedFile<'a>>,
}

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

/// Each package by name. Fails unless every file can be written where it
/// belongs.
pub fn stage<'a>(
  input: &'a Input,
  placement: &Placement<'_>,
) -> Result<Vec<StagedPackage<'a>>, AddError> {
  files::check_destination(&input.config_folder, &input.record_file)?;
  let mut staged = Vec::new();
  for package in &input.packages {
    let files = stage_package(placement, package)?;
    for file in &files {
      let root = placement.package_root(package.name.kind());
      files::check_destination(root, file.destination.path())?;
    }
    staged.push(StagedPackage { package, files });
  }
  staged.sort_by_key(|one| &one.package.name);
  placement::check_distinct(
    staged
      .iter()
      .flat_map(|one| &one.files)
      .map(|file| file.destination.path()),
  )?;
  Ok(staged)
}

fn stage_package<'a>(
  placement: &Placement<'_>,
  package: &'a FetchedPackage,
) -> Result<Vec<StagedFile<'a>>, PlanError> {
  package
    .files
    .iter()
    .filter(|(path, _)| {
      placement.barrel(package.name.kind()) || !path.is_barrel()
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
  let Inspected {
    body,
    exports_hook,
    has_relative_import,
  } = if imports::is_source(path.path()) {
    script(package, path, bytes)?
  } else {
    Inspected {
      body: Body::Asset(bytes.to_vec()),
      exports_hook: false,
      has_relative_import: false,
    }
  };
  let naming = placement.naming(package.name.kind(), exports_hook);
  Ok(StagedFile {
    source: path,
    destination: ProjectPath::new(placement, &package.name, path, naming),
    naming,
    has_relative_import,
    body,
  })
}

struct Inspected {
  body: Body,
  exports_hook: bool,
  has_relative_import: bool,
}

fn script(
  package: &FetchedPackage,
  path: &PackagePath,
  bytes: &[u8],
) -> Result<Inspected, PlanError> {
  let text = std::str::from_utf8(bytes).map_err(|error| {
    PlanError::SourceText(package.source.join(path.path()), error)
  })?;
  let source = imports::inspect(text);
  Ok(Inspected {
    body: Body::Script(text.to_owned()),
    exports_hook: source.exports_hook,
    has_relative_import: source
      .imports
      .iter()
      .any(|name| imports::is_relative(name)),
  })
}
