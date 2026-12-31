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
  INTERNAL, RELATIVE, RUNNER_ENTRY, RUNNER_PACKAGE,
};
use crate::config::Config;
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
  pub workspace: tempfile::TempDir,
  pub source: Source,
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
  let source = Source::detect(runner, project)?;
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
  let pending = components.into_iter().map(|(name, _)| name).collect();
  let packages =
    packages::collect(runner, folder, &source, located.config.style, pending)?;
  let (current, record) = current::current(
    project,
    &located.theme_file,
    &located.record_file,
    source.manager(),
  )?;
  let input = Input {
    config: located.config,
    config_folder: located.config_folder,
    workspace: chosen.workspace,
    source,
    packages,
    current,
    theme_file: located.theme_file,
    record_file: located.record_file,
    relative,
    internal,
  };
  Ok((input, record))
}

/// Installs the chosen components and both codemods, or checks that the
/// repository has built its own.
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
    check_codemods(runner, source, folder, &relative, &internal)?;
    return Ok((relative, internal));
  };
  let specs = components
    .iter()
    .map(|(_, release)| release.spec())
    .chain([relative.release.spec()])
    .collect::<Result<Vec<_>, _>>()?;
  let _step = progress.step("Fetching components");
  manager.install(runner, folder, &internal.release.spec()?, &specs)?;
  Ok((relative, internal))
}

fn check_codemods(
  runner: &Runner,
  source: &Source,
  workspace: &Path,
  relative: &Codemod,
  internal: &Codemod,
) -> Result<(), AddError> {
  for (name, entry) in [
    (RUNNER_PACKAGE, RUNNER_ENTRY),
    (&relative.release.package, CODEMOD_ENTRY),
    (&internal.release.package, CODEMOD_ENTRY),
  ] {
    let package = source.package_path(runner, workspace, name)?;
    source.built(source.folder(workspace).join(package).join(entry))?;
  }
  Ok(())
}
