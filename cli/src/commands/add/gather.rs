use super::{AddError, Options};
use crate::clients::codemods::{INTERNAL, RELATIVE};
use crate::clients::package_manager::PackageManager;
use crate::config::Config;
use crate::domains::catalogue::{Catalogue, Codemod, MANIFEST_PACKAGE};
use crate::domains::package::{
  Dependencies, Kind, PackageName, PackagePath, ProjectDependencies,
};
use crate::domains::placement;
use crate::domains::record::{self, Record};
use crate::utils::files;
use crate::utils::interrupt;
use crate::utils::paths::clean;
use crate::utils::process::Runner;
use crate::utils::terminal::{self, prompt};
use serde::{Deserialize, de::DeserializeOwned};
use std::collections::{BTreeSet, VecDeque};
use std::path::{Path, PathBuf};

pub struct Input {
  pub config: Config,
  pub config_folder: PathBuf,
  pub workspace: tempfile::TempDir,
  pub manager: PackageManager,
  pub packages: Vec<FetchedPackage>,
  pub project_dependencies: ProjectDependencies,
  pub theme_file: PathBuf,
  pub theme: Option<String>,
  pub record_file: PathBuf,
  pub relative: Codemod,
  pub internal: Codemod,
}

pub struct FetchedPackage {
  pub name: PackageName,
  pub version: String,
  pub source: PathBuf,
  pub dependencies: Dependencies,
  pub theme_tokens: Vec<String>,
  pub files: Vec<(PackagePath, Vec<u8>)>,
}

#[derive(Deserialize)]
struct PackageJson {
  version: String,
  #[serde(flatten)]
  dependencies: Dependencies,
}

#[derive(Default, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Meta {
  theme_tokens: Vec<String>,
}

pub fn gather(
  runner: &Runner,
  project: &Path,
  config_file: &Path,
  options: Options,
) -> Result<(Input, Record), AddError> {
  let config_file = clean(&project.join(config_file));
  let config_folder = config_file.parent().unwrap_or(project).to_owned();
  let text = files::read(&config_file)?
    .ok_or_else(|| AddError::MissingConfig(config_file.clone()))?;
  let config = Config::parse(&text)
    .map_err(|error| AddError::Config(config_file, error))?;

  let record_file = config_folder.join(record::FILE_NAME);
  let record = match files::read(&record_file)? {
    Some(text) => Record::parse(&text)
      .map_err(|error| AddError::Record(record_file.clone(), error))?,
    None => Record::default(),
  };

  let package_json = project.join("package.json");
  let project_dependencies = match files::read(&package_json)? {
    Some(text) => parse_json(&package_json, &text)?,
    None => ProjectDependencies::default(),
  };
  let theme_file = placement::theme_file(&config, &config_folder);
  let theme = files::read(&theme_file)?;
  let manager = PackageManager::detect(project)?;
  let mut workspace = new_workspace(project, manager)?;
  let manifest = fetch_manifest(runner, workspace.path(), manager)?;
  let names = if options.names.is_empty() {
    // Not held over the prompt, where an interrupt ends the process at once.
    drop(workspace);
    let picked = pick(manifest.names())?;
    workspace = new_workspace(project, manager)?;
    picked
  } else {
    options.names
  };
  let components = manifest.components(&names)?;
  let relative = manifest.codemod(RELATIVE)?.clone();
  let internal = manifest.codemod(INTERNAL)?.clone();
  let specs = components
    .iter()
    .map(|(_, release)| release.spec())
    .chain([relative.release.spec()])
    .collect::<Result<Vec<_>, _>>()?;
  let folder = workspace.path();
  manager.install(runner, folder, &internal.release.spec()?, &specs)?;

  let pending = components.into_iter().map(|(name, _)| name).collect();
  let packages = collect_packages(folder, manager, &config, pending)?;
  let input = Input {
    config,
    config_folder,
    workspace,
    manager,
    packages,
    project_dependencies,
    theme_file,
    theme,
    record_file,
    relative,
    internal,
  };
  Ok((input, record))
}

/// An empty folder for `manager` to install into, removed when dropped.
fn new_workspace(
  project: &Path,
  manager: PackageManager,
) -> Result<tempfile::TempDir, AddError> {
  let workspace = files::workspace(project)?;
  manager.prepare(workspace.path())?;
  Ok(workspace)
}

fn fetch_manifest(
  runner: &Runner,
  folder: &Path,
  manager: PackageManager,
) -> Result<Catalogue, AddError> {
  manager.install(runner, folder, MANIFEST_PACKAGE, &[])?;
  let path = folder
    .join(manager.package_path(folder, MANIFEST_PACKAGE)?)
    .join("dist/index.json");
  Ok(Catalogue::parse(&read_required(&path)?)?)
}

/// Asks which of the `available` components to add.
fn pick(available: Vec<String>) -> Result<Vec<String>, AddError> {
  if !terminal::is_interactive() {
    return Err(AddError::NoNames(available.join(", ")));
  }
  interrupt::check()?;
  let picked = interrupt::ending_the_process(|| {
    prompt::multi_select("Components to add", available)
  })?;
  if picked.is_empty() {
    return Err(AddError::NothingSelected);
  }
  Ok(picked)
}

fn collect_packages(
  folder: &Path,
  manager: PackageManager,
  config: &Config,
  mut pending: VecDeque<PackageName>,
) -> Result<Vec<FetchedPackage>, AddError> {
  let mut seen = BTreeSet::new();
  let mut packages = Vec::new();
  while let Some(name) = pending.pop_front() {
    if !seen.insert(name.clone()) {
      continue;
    }
    let root = manager.package_path(folder, &name.installed_as())?;
    let PackageJson {
      version,
      dependencies,
    } = read_json(&folder.join(&root).join("package.json"))?;
    let meta = match name.kind {
      Kind::Component => read_json(&folder.join(&root).join("meta.json"))?,
      Kind::Lib => Meta::default(),
    };
    pending.extend(dependencies.internal()?);
    let source = root.join(name.source_folder(config.style));
    let paths = files::tree(&folder.join(&source))?
      .into_iter()
      .map(PackagePath::new)
      .collect::<Result<Vec<_>, _>>()?;
    let files = paths
      .into_iter()
      .filter(|path| !path.is_test())
      .map(|path| {
        let bytes = files::read_bytes(&folder.join(&source).join(path.path()))?;
        Ok((path, bytes))
      })
      .collect::<Result<_, AddError>>()?;
    packages.push(FetchedPackage {
      name,
      version,
      source,
      dependencies,
      theme_tokens: meta.theme_tokens,
      files,
    });
  }
  Ok(packages)
}

fn read_required(path: &Path) -> Result<String, AddError> {
  files::read(path)?.ok_or_else(|| AddError::MissingFile(path.to_owned()))
}

fn read_json<T: DeserializeOwned>(path: &Path) -> Result<T, AddError> {
  parse_json(path, &read_required(path)?)
}

fn parse_json<T: DeserializeOwned>(
  path: &Path,
  text: &str,
) -> Result<T, AddError> {
  serde_json::from_str(text)
    .map_err(|error| AddError::Json(path.to_owned(), error))
}
