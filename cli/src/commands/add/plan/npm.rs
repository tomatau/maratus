use super::stage::Staged;
use crate::commands::add::{AddError, gather::Input};
use crate::domains::{imports, package::Additions};

/// Checks what the rewritten files import, and lists the npm packages that the
/// project does not declare.
pub fn packages(
  input: &Input,
  staged: &Staged<'_>,
) -> Result<Vec<String>, AddError> {
  let written = staged
    .values()
    .flatten()
    .map(|file| file.destination.path())
    .collect();
  let mut additions = Additions::default();
  for package in &input.packages {
    for file in &staged[&package.name] {
      let Some(text) = file.script() else {
        continue;
      };
      let specifiers = imports::inspect(text).imports;
      let path = file.destination.path();
      let used =
        imports::external(path, &specifiers, &written, &package.dependencies)?;
      for name in used {
        if !input.current.dependencies.declares(name) {
          let range = package.dependencies.range(name);
          let range = range.expect("an external import is declared");
          additions.require(name, range, &package.name)?;
        }
      }
    }
  }
  Ok(additions.specs())
}
