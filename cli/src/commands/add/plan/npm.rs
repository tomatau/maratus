use super::stage::StagedPackage;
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
  staged: &[StagedPackage<'_>],
) -> Result<Option<Install>, AddError> {
  let written = staged
    .iter()
    .flat_map(|one| &one.files)
    .map(|file| file.destination.path())
    .collect();
  let mut install =
    input.manager.map(|manager| (manager, Additions::default()));
  for StagedPackage { package, files } in staged {
    for file in files {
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
