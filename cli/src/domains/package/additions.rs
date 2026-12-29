use super::range::{self, Declared};
use super::{PackageError, PackageName};
use std::collections::BTreeMap;

/// The npm packages to install, with one range for each name.
#[derive(Default)]
pub struct Additions<'a>(BTreeMap<String, Declared<'a>>);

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
      Some(&held) => range::choose(name, held, (range, by))?,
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
