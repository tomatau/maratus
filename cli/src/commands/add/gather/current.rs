//! What the project holds now. It is read after the picker and the fetches,
//! which take long enough for a person to edit.

use super::json::parse_json;
use crate::commands::add::AddError;
use crate::domains::package::ProjectDependencies;
use crate::domains::record::Record;
use crate::utils::files;
use std::path::Path;

pub struct Current {
  pub dependencies: ProjectDependencies,
  pub theme: Option<String>,
  /// A theme that the person links elsewhere is written through.
  pub theme_linked: bool,
  pub record_text: Option<String>,
}

pub fn current(
  project: &Path,
  theme_file: &Path,
  record_file: &Path,
) -> Result<(Current, Record), AddError> {
  let record_text = files::read(record_file)?;
  let record = match &record_text {
    Some(text) => Record::parse(text)
      .map_err(|error| AddError::Record(record_file.into(), error))?,
    None => Record::default(),
  };
  let package_json = project.join("package.json");
  let dependencies = match files::read(&package_json)? {
    Some(text) => parse_json(&package_json, &text)?,
    None => ProjectDependencies::default(),
  };
  let current = Current {
    dependencies,
    theme: files::read(theme_file)?,
    theme_linked: files::is_link(theme_file),
    record_text,
  };
  Ok((current, record))
}
