use crate::config::Style;
use crate::domains::catalogue::package_segment;
use serde::Deserialize;
use std::collections::{BTreeMap, BTreeSet};
use std::path::{Path, PathBuf};

#[derive(Clone, Copy, Eq, Ord, PartialEq, PartialOrd)]
pub enum Kind {
  Component,
  Lib,
}

#[derive(Clone, Eq, Ord, PartialEq, PartialOrd)]
pub struct PackageName {
  pub kind: Kind,
  pub name: String,
}

impl PackageName {
  pub fn installed_as(&self) -> String {
    let prefix = match self.kind {
      Kind::Component => "@maratus-registry",
      Kind::Lib => "@maratus-lib",
    };
    format!("{prefix}/{}", self.name)
  }

  pub fn imported_as(&self) -> String {
    match self.kind {
      Kind::Component => format!("@maratus-component/{}", self.name),
      Kind::Lib => self.installed_as(),
    }
  }

  pub fn source_folder(&self, style: Style) -> &'static str {
    match self.kind {
      Kind::Lib => "src",
      Kind::Component => match style {
        Style::CssFiles => "css-files",
        Style::CssModules => "css-modules",
        Style::TailwindCss => "tailwind-css",
      },
    }
  }
}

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
      .filter_map(|name| {
        let (kind, segment) =
          if let Some(name) = name.strip_prefix("@maratus-registry/") {
            (Kind::Component, name)
          } else {
            (Kind::Lib, name.strip_prefix("@maratus-lib/")?)
          };
        Some(if package_segment(segment) {
          Ok(PackageName {
            kind,
            name: segment.to_owned(),
          })
        } else {
          Err(PackageError::InvalidName(name.clone()))
        })
      })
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

/// The npm packages to install, with one range for each name.
#[derive(Default)]
pub struct Additions<'a>(BTreeMap<String, (&'a str, &'a PackageName)>);

impl<'a> Additions<'a> {
  pub fn require(
    &mut self,
    name: &str,
    range: &'a str,
    by: &'a PackageName,
  ) -> Result<(), PackageError> {
    check_spec(name, range, by)?;
    let wanted = match self.0.get(name) {
      None => (range, by),
      Some(&(first, first_by)) => match narrower(first, range) {
        Some(chosen) if chosen == first => (first, first_by),
        Some(_) => (range, by),
        None => {
          return Err(PackageError::RangeConflict {
            name: name.to_owned(),
            first: format!("{} declares {first}", first_by.installed_as()),
            second: format!("{} declares {range}", by.installed_as()),
          });
        }
      },
    };
    self.0.insert(name.to_owned(), wanted);
    Ok(())
  }

  pub fn specs(self) -> Vec<String> {
    self
      .0
      .into_iter()
      .map(|(name, (range, _))| format!("{name}@{range}"))
      .collect()
  }
}

/// Both go to the package manager as typed, so neither may be a flag, a URL, a
/// path, or what a Windows shell would expand.
fn check_spec(
  name: &str,
  range: &str,
  by: &PackageName,
) -> Result<(), PackageError> {
  if npm_name(name) && version_range(range) {
    return Ok(());
  }
  Err(PackageError::UnsafeSpec {
    spec: format!("{name}@{range}"),
    by: by.installed_as(),
  })
}

fn npm_name(name: &str) -> bool {
  let part = |part: &str| {
    !part.is_empty()
      && !part.starts_with('.')
      && part
        .bytes()
        .all(|c| c.is_ascii_alphanumeric() || b"-._~".contains(&c))
  };
  match name.strip_prefix('@') {
    Some(scoped) => scoped
      .split_once('/')
      .is_some_and(|(scope, name)| part(scope) && part(name)),
    None => !name.starts_with('-') && part(name),
  }
}

/// The characters of semver ranges, and of tags.
fn version_range(range: &str) -> bool {
  range
    .bytes()
    .all(|c| c.is_ascii_alphanumeric() || b" .-+^~<>=|*".contains(&c))
}

/// The range whose versions all satisfy the other too. Only equal ranges, and
/// carets of one major version, are compared.
fn narrower<'a>(first: &'a str, second: &'a str) -> Option<&'a str> {
  if first == second {
    return Some(first);
  }
  let (first_floor, second_floor) = (caret_floor(first)?, caret_floor(second)?);
  (first_floor[0] == second_floor[0]).then_some(if first_floor > second_floor {
    first
  } else {
    second
  })
}

/// `^1.2.3` as its numbers. A `^0` range is narrower than a major, so it has
/// none.
fn caret_floor(range: &str) -> Option<[u64; 3]> {
  let parts = range.strip_prefix('^')?.split('.');
  let numbers: Vec<u64> =
    parts.map(str::parse).collect::<Result<_, _>>().ok()?;
  let floor: [u64; 3] = numbers.try_into().ok()?;
  (floor[0] > 0).then_some(floor)
}

#[derive(Debug, thiserror::Error)]
pub enum PackageError {
  #[error("invalid internal package name '{0}'")]
  InvalidName(String),
  #[error("invalid package path {}", .0.display())]
  InvalidPath(PathBuf),
  #[error("cannot choose a range for {name}: {first}, and {second}")]
  RangeConflict {
    name: String,
    first: String,
    second: String,
  },
  #[error(
    "cannot install '{spec}', which {by} declares: it needs an npm package \
     name and a version range"
  )]
  UnsafeSpec { spec: String, by: String },
}

#[derive(Clone, Eq, Ord, PartialEq, PartialOrd)]
pub struct PackagePath(PathBuf);

impl PackagePath {
  pub fn new(path: PathBuf) -> Result<Self, PackageError> {
    if !path.as_os_str().is_empty()
      && path.components().all(|part| {
        if let std::path::Component::Normal(name) = part {
          name
            .to_str()
            // A leading `-` would reach the formatter as a flag.
            .is_some_and(|name| {
              !name.starts_with('-') && !name.contains(['\\', ':'])
            })
        } else {
          false
        }
      })
    {
      Ok(Self(path))
    } else {
      Err(PackageError::InvalidPath(path))
    }
  }

  pub fn path(&self) -> &Path {
    &self.0
  }

  pub fn is_test(&self) -> bool {
    let name = self.0.file_name().unwrap_or_default().to_string_lossy();
    name
      .split('.')
      .skip(1)
      .any(|part| matches!(part, "test" | "test-d" | "spec" | "cy"))
  }

  pub fn is_barrel(&self) -> bool {
    self
      .0
      .file_name()
      .and_then(|name| name.to_str())
      .is_some_and(|name| matches!(name, "index.ts" | "index.tsx"))
  }
}
