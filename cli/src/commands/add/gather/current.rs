//! What the project holds now. It is read after the picker and the fetches,
//! which take long enough for a person to edit.

use super::json::parse_json;
use crate::clients::package_manager::PackageManager;
use crate::commands::add::AddError;
use crate::domains::package::ProjectDependencies;
use crate::domains::record::Record;
use crate::utils::files;
use std::path::Path;

/// Deno reads the first of these that the project has.
const DENO_CONFIGS: [&str; 2] = ["deno.json", "deno.jsonc"];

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
  manager: Option<PackageManager>,
) -> Result<(Current, Record), AddError> {
  let record_text = files::read(record_file)?;
  let record = match &record_text {
    Some(text) => Record::parse(text)
      .map_err(|error| AddError::Record(record_file.into(), error))?,
    None => Record::default(),
  };
  let current = Current {
    dependencies: declared(project, manager)?,
    theme: files::read(theme_file)?,
    theme_linked: files::is_link(theme_file),
    record_text,
  };
  Ok((current, record))
}

fn declared(
  project: &Path,
  manager: Option<PackageManager>,
) -> Result<ProjectDependencies, AddError> {
  let package_json = project.join("package.json");
  let mut dependencies: ProjectDependencies = match files::read(&package_json)?
  {
    Some(text) => parse_json(&package_json, &text)?,
    None => ProjectDependencies::default(),
  };
  if !matches!(manager, Some(PackageManager::Deno)) {
    return Ok(dependencies);
  }
  for config in DENO_CONFIGS.map(|name| project.join(name)) {
    if let Some(text) = files::read(&config)? {
      dependencies
        .declare_imports(&text)
        .map_err(|error| AddError::Json(config, error))?;
      break;
    }
  }
  Ok(dependencies)
}
