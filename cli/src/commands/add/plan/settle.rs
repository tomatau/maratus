use crate::commands::add::{AddError, gather::Input};
use crate::domains::{
  change::{self, Change, ChangeError, Planned},
  package::Kind,
  record::{Component, Record},
};
use crate::utils::paths;
use std::path::Path;

/// The whole change, with the components it adds noted in the record.
pub fn settle(
  project: &Path,
  input: &Input,
  mut record: Record,
  files: Vec<Planned>,
  overwrite: bool,
) -> Result<Change, AddError> {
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

fn note_components(record: &mut Record, input: &Input) {
  for package in &input.packages {
    if let Kind::Component = package.name.kind {
      let component = Component {
        package: package.name.installed_as(),
        version: package.version.clone(),
        style: input.config.style,
      };
      record.set_component(package.name.name.clone(), component);
    }
  }
}
