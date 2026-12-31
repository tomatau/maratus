//! Whether each import of a placed file can be met.

use super::specifiers::{candidates, is_internal, is_relative, package_name};
use crate::domains::package::{Dependencies, PackageName};
use crate::utils::paths::clean;
use std::collections::{BTreeMap, BTreeSet};
use std::path::{Path, PathBuf};

#[derive(Debug, thiserror::Error)]
pub enum ImportError {
  #[error("cannot resolve import '{specifier}' in {}", path.display())]
  Unresolved { path: PathBuf, specifier: String },
  #[error(
    "cannot resolve import '{specifier}' in {}: not a declared dependency",
    path.display()
  )]
  Undeclared { path: PathBuf, specifier: String },
}

/// The Maratus packages that a file imports, each of which must be one that
/// its own package depends on.
pub fn internal<'a>(
  path: &Path,
  specifiers: &[String],
  depended_on: &'a BTreeMap<String, PackageName>,
) -> Result<Vec<&'a PackageName>, ImportError> {
  specifiers
    .iter()
    .filter(|specifier| is_internal(specifier))
    .map(|specifier| {
      depended_on
        .get(specifier)
        .ok_or_else(|| unresolved(path, specifier))
    })
    .collect()
}

/// The npm packages that a rewritten file imports. Anything else it imports
/// must be a file that is written with it.
pub fn external<'a>(
  path: &Path,
  specifiers: &[String],
  written: &BTreeSet<&Path>,
  declared: &'a Dependencies,
) -> Result<Vec<(&'a str, &'a str)>, ImportError> {
  let mut packages = Vec::new();
  for specifier in specifiers {
    if is_internal(specifier) {
      return Err(unresolved(path, specifier));
    }
    if is_relative(specifier) {
      check_written(path, specifier, written)?;
    } else {
      packages.push(declared_package(path, specifier, declared)?);
    }
  }
  Ok(packages)
}

fn check_written(
  path: &Path,
  specifier: &str,
  written: &BTreeSet<&Path>,
) -> Result<(), ImportError> {
  let folder = path.parent().expect("a placed file has a folder");
  let base = clean(&folder.join(specifier));
  if candidates(&base).any(|file| written.contains(file.as_path())) {
    Ok(())
  } else {
    Err(unresolved(path, specifier))
  }
}

fn declared_package<'a>(
  path: &Path,
  specifier: &str,
  declared: &'a Dependencies,
) -> Result<(&'a str, &'a str), ImportError> {
  package_name(specifier)
    .and_then(|name| declared.declared_range(name))
    .ok_or_else(|| ImportError::Undeclared {
      path: path.into(),
      specifier: specifier.into(),
    })
}

fn unresolved(path: &Path, specifier: &str) -> ImportError {
  ImportError::Unresolved {
    path: path.into(),
    specifier: specifier.into(),
  }
}
