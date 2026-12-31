//! What the project holds now. It is read after the picker and the fetches,
//! which take long enough for a person to edit.

use super::json::parse_json;
use crate::clients::package_manager::PackageManager;
use crate::commands::add::AddError;
use crate::domains::package::ProjectDependencies;
use crate::domains::record::Record;
use crate::utils::files;
use std::path::{Path, PathBuf};

/// Deno reads the first of these that the project has.
const DENO_CONFIGS: [&str; 2] = ["deno.json", "deno.jsonc"];

pub type DependencyFiles = Vec<(PathBuf, Option<String>)>;

pub struct Current {
  pub dependency_files: DependencyFiles,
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
  let (dependencies, dependency_files) = declared(project, manager)?;
  let current = Current {
    dependency_files,
    dependencies,
    theme: files::read(theme_file)?,
    theme_linked: files::is_link(theme_file),
    record_text,
  };
  Ok((current, record))
}

fn declared(
  project: &Path,
  manager: Option<PackageManager>,
) -> Result<(ProjectDependencies, DependencyFiles), AddError> {
  let package_json = project.join("package.json");
  let text = files::read(&package_json)?;
  let mut dependencies = match &text {
    Some(text) => parse_json(&package_json, text)?,
    None => ProjectDependencies::default(),
  };
  let mut seen = vec![(package_json, text)];
  if matches!(manager, Some(PackageManager::Deno)) {
    for config in DENO_CONFIGS.map(|name| project.join(name)) {
      let text = files::read(&config)?;
      if let Some(content) = &text {
        dependencies
          .declare_imports(content)
          .map_err(|error| AddError::Json(config.clone(), error))?;
        seen.push((config, text));
        break;
      }
      seen.push((config, text));
    }
  }
  Ok((dependencies, seen))
}
