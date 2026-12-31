use super::stage::{Body, StagedPackage};
use crate::commands::add::{AddError, gather::Input};
use crate::domains::{
  change::{self, Change, ChangeError, Planned},
  package::Kind,
  record::{Component, Record},
};
use crate::utils::{files, paths};
use std::path::Path;

/// The whole change, with the components it adds noted in the record.
pub fn settle(
  project: &Path,
  input: &Input,
  mut record: Record,
  staged: Vec<StagedPackage<'_>>,
  overwrite: bool,
) -> Result<Change, AddError> {
  let files = planned(staged)?;
  note_components(&mut record, input);
  change::change(record, &input.config_folder, files, overwrite).map_err(
    |error| match error {
      ChangeError::Blocked(blocked) => {
        let shown = blocked.iter().map(|path| paths::relative(path, project));
        AddError::blocked(shown)
      }
      error => error.into(),
    },
  )
}

/// The files to settle, each with what the project holds in its place.
fn planned(staged: Vec<StagedPackage<'_>>) -> Result<Vec<Planned>, AddError> {
  staged
    .into_iter()
    .flat_map(|StagedPackage { package, files }| {
      let package = package.name.installed_as();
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

fn note_components(record: &mut Record, input: &Input) {
  for package in &input.packages {
    if let Kind::Component = package.name.kind() {
      let component = Component {
        package: package.name.installed_as(),
        version: package.version.clone(),
        style: input.config.style,
      };
      record.set_component(package.name.segment().to_owned(), component);
    }
  }
}
