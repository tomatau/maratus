//! Local workspace folders, indexed by their package.json names.

use super::json::parse_json;
use crate::commands::add::AddError;
use crate::config::repository;
use crate::utils::files;
use serde::Deserialize;
use std::collections::BTreeMap;
use std::path::{Path, PathBuf};

const REPO_FILE: &str = "repo.yml";

pub struct Repository {
  pub folder: PathBuf,
  packages: BTreeMap<String, PathBuf>,
}

#[derive(Deserialize)]
struct Package {
  name: String,
}

impl Repository {
  pub fn detect(project: &Path) -> Result<Option<Self>, AddError> {
    let path = project.join(REPO_FILE);
    let text = files::read(&path)?;
    let Some(text) = text.filter(|text| repository::is_maratus(text)) else {
      return Ok(None);
    };
    let workspaces = repository::paths(&text)
      .map_err(|workspace| AddError::MissingWorkspace(path, workspace))?;
    let mut packages = BTreeMap::new();
    for workspace in workspaces {
      index(project, Path::new(workspace), &mut packages)?;
    }
    Ok(Some(Self {
      folder: project.into(),
      packages,
    }))
  }

  pub fn package_path(&self, package: &str) -> Result<PathBuf, AddError> {
    self
      .packages
      .get(package)
      .cloned()
      .ok_or_else(|| AddError::MissingPackage(package.to_owned()))
  }
}

fn index(
  project: &Path,
  workspace: &Path,
  packages: &mut BTreeMap<String, PathBuf>,
) -> Result<(), AddError> {
  for folder in files::folders(&project.join(workspace))? {
    let package = workspace.join(folder);
    let path = project.join(&package).join("package.json");
    if let Some(text) = files::read(&path)? {
      let Package { name } = parse_json(&path, &text)?;
      packages.insert(name, package);
    }
  }
  Ok(())
}
