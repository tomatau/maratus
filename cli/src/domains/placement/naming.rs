//! What a package's file is called in the project.

use crate::config::FileNaming;
use crate::domains::package::{Kind, PackageName, PackagePath};
use std::path::PathBuf;

pub fn renamed(
  package: &PackageName,
  path: &PackagePath,
  naming: FileNaming,
) -> PathBuf {
  let path = path.path();
  let base = path
    .file_name()
    .and_then(|value| value.to_str())
    .expect("validated package path");
  let changed = match naming {
    FileNaming::KebabCase => kebab_file(base),
    FileNaming::MatchExport if package.kind() == Kind::Component => {
      export_file(package.segment(), base)
    }
    FileNaming::MatchExport => None,
  };
  changed.map_or_else(|| path.to_owned(), |name| path.with_file_name(name))
}

/// Nothing for a file that keeps its name.
fn kebab_file(base: &str) -> Option<String> {
  let (stem, ext) = base.rsplit_once('.').unwrap_or((base, ""));
  if stem == "index" || stem.is_empty() {
    return None;
  }
  let mut name = kebab_case(stem);
  if base.contains('.') {
    name.push('.');
    name.push_str(ext);
  }
  Some(name)
}

/// The component's own stylesheet takes its name in title case.
fn export_file(component: &str, base: &str) -> Option<String> {
  let suffix = [".module.css", ".css"].into_iter().find(|suffix| {
    base.strip_suffix(suffix).is_some_and(|stem| {
      stem == component || stem == component.replace('-', "")
    })
  })?;
  Some(title_case(component) + suffix)
}

/// What a person calls the package, spelt as its files are.
pub fn label(package: &PackageName, naming: FileNaming) -> String {
  match naming {
    FileNaming::MatchExport if package.kind() == Kind::Component => {
      title_case(package.segment())
    }
    FileNaming::MatchExport | FileNaming::KebabCase => {
      package.segment().to_owned()
    }
  }
}

fn title_case(name: &str) -> String {
  name
    .split('-')
    .filter(|part| !part.is_empty())
    .map(|part| part[..1].to_ascii_uppercase() + &part[1..])
    .collect()
}

fn kebab_case(name: &str) -> String {
  let mut result = String::with_capacity(name.len());
  for c in name.chars() {
    if c.is_ascii_uppercase() && !result.is_empty() {
      result.push('-');
    }
    result.push(c.to_ascii_lowercase());
  }
  result
}
