//! Imports from one Maratus package to another.

mod options;

use super::{PlanError, relative_to};
use crate::clients::codemods::{Options, SourceFile};
use crate::commands::add::{
  AddError,
  gather::{FetchedPackage, Input},
  plan::stage::{Body, Staged, StagedFile},
};
use crate::domains::{
  imports,
  package::{PackageError, PackageName},
  placement::Placement,
};
use crate::utils::process::Runner;
use std::collections::{BTreeMap, BTreeSet};
use std::path::Path;

/// The Maratus packages that are imported, and the files that import them.
type Importers<'a, 'b> = (BTreeSet<PackageName>, Vec<&'a mut StagedFile<'b>>);

pub fn rewrite(
  runner: &Runner,
  input: &Input,
  project: &Path,
  placement: &Placement<'_>,
  staged: &mut Staged<'_>,
) -> Result<(), AddError> {
  let (used, scripts) = importers(input, staged)?;
  if scripts.is_empty() {
    return Ok(());
  }
  let anchor = anchor(project, placement, &used, &scripts)?;
  let packages = options::packages(input, placement, &used, anchor)?;
  let request = sources(&scripts, anchor)?;
  let mut reply = input.codemods.rewrite(
    runner,
    &input.internal.release.package,
    &input.internal.export_name,
    request,
    Options::Internal { packages },
  )?;
  for file in scripts {
    let path = relative_to(file.destination.path(), anchor)?;
    file.body = Body::Script(
      reply
        .remove(&path)
        .expect("the reply covers exactly the requested files"),
    );
  }
  Ok(())
}

fn importers<'a, 'b>(
  input: &Input,
  staged: &'a mut Staged<'b>,
) -> Result<Importers<'a, 'b>, AddError> {
  let mut used_packages = BTreeSet::new();
  let mut scripts = Vec::new();
  let fetched: BTreeMap<_, _> = input
    .packages
    .iter()
    .map(|package| (&package.name, package))
    .collect();
  for (name, files) in staged {
    let available = imported_names(fetched[name])?;
    for file in files {
      let Some(text) = file.script() else {
        continue;
      };
      let specifiers = imports::inspect(text).imports;
      let used =
        imports::internal(file.destination.path(), &specifiers, &available)?;
      if !used.is_empty() {
        used_packages.extend(used.into_iter().cloned());
        scripts.push(file);
      }
    }
  }
  Ok((used_packages, scripts))
}

/// The names that `package` may import its dependencies by.
fn imported_names(
  package: &FetchedPackage,
) -> Result<BTreeMap<String, PackageName>, PackageError> {
  Ok(
    package
      .dependencies
      .internal(&package.name)?
      .into_iter()
      .map(|name| (name.imported_as(), name))
      .collect(),
  )
}

/// The nearest folder, from the project up, that holds every file concerned.
fn anchor<'a>(
  project: &'a Path,
  placement: &Placement<'_>,
  used: &BTreeSet<PackageName>,
  scripts: &[&mut StagedFile<'_>],
) -> Result<&'a Path, PlanError> {
  let destinations: Vec<_> = used
    .iter()
    .map(|name| placement.destination(name))
    .collect();
  project
    .ancestors()
    .find(|root| {
      destinations.iter().all(|path| path.starts_with(root))
        && scripts
          .iter()
          .all(|file| file.destination.path().starts_with(root))
    })
    .ok_or_else(|| PlanError::WirePath(placement.components.clone()))
}

fn sources(
  scripts: &[&mut StagedFile<'_>],
  anchor: &Path,
) -> Result<Vec<SourceFile>, PlanError> {
  scripts
    .iter()
    .filter_map(|file| {
      let source_text = file.script()?.to_owned();
      let path = relative_to(file.destination.path(), anchor);
      Some(path.map(|path| SourceFile { path, source_text }))
    })
    .collect()
}
