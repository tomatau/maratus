use super::stage::Staged;
use crate::clients::package_manager::PackageManager;
use crate::commands::add::{AddError, gather::Input};
use crate::domains::{imports, package::Additions};

pub struct Install {
  pub manager: PackageManager,
  pub first: String,
  pub rest: Vec<String>,
}

/// Checks imports in either mode; only npm projects need an install.
pub fn packages(
  input: &Input,
  staged: &Staged<'_>,
) -> Result<Option<Install>, AddError> {
  let written = staged
    .values()
    .flatten()
    .map(|file| file.destination.path())
    .collect();
  let mut install = input
    .source
    .manager()
    .map(|manager| (manager, Additions::default()));
  for package in &input.packages {
    for file in &staged[&package.name] {
      let Some(text) = file.script() else {
        continue;
      };
      let specifiers = imports::inspect(text).imports;
      let path = file.destination.path();
      let used =
        imports::external(path, &specifiers, &written, &package.dependencies)?;
      if let Some((_, additions)) = &mut install {
        for (name, range) in used {
          if !input.current.dependencies.declares(name) {
            additions.require(name, range, &package.name)?;
          }
        }
      }
    }
  }
  Ok(install.and_then(|(manager, additions)| {
    let mut specs = additions.specs().into_iter();
    Some(Install {
      manager,
      first: specs.next()?,
      rest: specs.collect(),
    })
  }))
}
