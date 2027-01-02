mod choose;
mod current;
mod json;
mod located;
mod packages;
mod repository;
mod source;

pub use current::{Current, DependencyFiles};
pub use packages::FetchedPackage;

use super::{AddError, Options};
use crate::clients::codemods::{
  CodemodRunner, INTERNAL, RELATIVE, RUNNER_ENTRY, RUNNER_PACKAGE, Start,
};
use crate::clients::package_manager;
use crate::config::{Config, PackageManager};
use crate::domains::catalogue::{Catalogue, Codemod, Release};
use crate::domains::package::PackageName;
use crate::domains::record::Record;
use crate::utils::{process::Runner, terminal::progress::Progress};
use source::Source;
use std::path::{Path, PathBuf};

const CODEMOD_ENTRY: &str = "dist/index.mjs";

pub struct Input {
  pub config: Config,
  pub config_folder: PathBuf,
  pub codemods: CodemodRunner,
  pub manager: Option<PackageManager>,
  pub packages: Vec<FetchedPackage>,
  pub current: Current,
  pub theme_file: PathBuf,
  pub record_file: PathBuf,
  pub relative: Codemod,
  pub internal: Codemod,
}

pub fn gather(
  runner: &Runner,
  progress: Progress,
  project: &Path,
  config_file: &Path,
  options: Options,
) -> Result<(Input, Record), AddError> {
  let located = located::locate(project, config_file)?;
  let source = Source::choose(project, &located)?;
  let chosen =
    choose::choose(runner, progress, project, &source, options.names)?;
  let folder = chosen.workspace.path();
  let components = chosen.manifest.components(&chosen.names)?;
  let (relative, internal) = prepare_packages(
    runner,
    progress,
    folder,
    &source,
    &chosen.manifest,
    &components,
  )?;
  let manager = source.manager();
  let start = codemod_start(runner, &source, folder, [&relative, &internal])?;
  let pending = components.into_iter().map(|(name, _)| name).collect();
  let packages =
    packages::collect(runner, folder, &source, located.config.style, pending)?;
  let (current, record) = current::current(
    project,
    &located.theme_file,
    &located.record_file,
    manager,
  )?;
  let input = Input {
    config: located.config,
    config_folder: located.config_folder,
    codemods: CodemodRunner {
      folder: source.folder(chosen.workspace.path()).to_owned(),
      workspace: chosen.workspace,
      start,
    },
    manager,
    packages,
    current,
    theme_file: located.theme_file,
    record_file: located.record_file,
    relative,
    internal,
  };
  Ok((input, record))
}

/// Installs the chosen components and both codemods outside the repository.
fn prepare_packages(
  runner: &Runner,
  progress: Progress,
  folder: &Path,
  source: &Source,
  manifest: &Catalogue,
  components: &[(PackageName, &Release)],
) -> Result<(Codemod, Codemod), AddError> {
  let relative = manifest.codemod(RELATIVE)?.clone();
  let internal = manifest.codemod(INTERNAL)?.clone();
  let Some(manager) = source.manager() else {
    return Ok((relative, internal));
  };
  let specs = components
    .iter()
    .map(|(_, release)| release.spec())
    .chain([relative.release.spec()])
    .collect::<Result<Vec<_>, _>>()?;
  let _step = progress.step("Fetching components");
  package_manager::install(
    manager,
    runner,
    folder,
    &internal.release.spec()?,
    &specs,
  )?;
  Ok((relative, internal))
}

/// How to start the codemod runner. The repository must have built it, and
/// each codemod.
fn codemod_start(
  runner: &Runner,
  source: &Source,
  workspace: &Path,
  codemods: [&Codemod; 2],
) -> Result<Start, AddError> {
  let built = |name: &str, entry| {
    let package = source.package_path(runner, workspace, name)?;
    source.built(source.folder(workspace).join(package).join(entry))
  };
  let entry = built(RUNNER_PACKAGE, RUNNER_ENTRY)?;
  if source.manager().is_some() {
    return Ok(Start::installed(runner, workspace, entry));
  }
  for codemod in codemods {
    built(&codemod.release.package, CODEMOD_ENTRY)?;
  }
  Ok(Start::Node(entry))
}
