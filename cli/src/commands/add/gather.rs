mod choose;
mod current;
mod json;
mod located;
mod packages;

pub use current::Current;
pub use packages::FetchedPackage;

use super::{AddError, Options};
use crate::clients::codemods::{INTERNAL, RELATIVE};
use crate::clients::package_manager::PackageManager;
use crate::config::Config;
use crate::domains::catalogue::{Catalogue, Codemod, Release};
use crate::domains::package::PackageName;
use crate::domains::record::Record;
use crate::utils::process::Runner;
use std::path::{Path, PathBuf};

pub struct Input {
  pub config: Config,
  pub config_folder: PathBuf,
  pub workspace: tempfile::TempDir,
  pub manager: PackageManager,
  pub packages: Vec<FetchedPackage>,
  pub current: Current,
  pub theme_file: PathBuf,
  pub record_file: PathBuf,
  pub relative: Codemod,
  pub internal: Codemod,
}

pub fn gather(
  runner: &Runner,
  project: &Path,
  config_file: &Path,
  options: Options,
) -> Result<(Input, Record), AddError> {
  let located = located::locate(project, config_file)?;
  let manager = PackageManager::detect(project)?;
  let chosen = choose::choose(runner, project, manager, options.names)?;
  let folder = chosen.workspace.path();
  let components = chosen.manifest.components(&chosen.names)?;
  let (relative, internal) =
    install(runner, folder, manager, &chosen.manifest, &components)?;
  let pending = components.into_iter().map(|(name, _)| name).collect();
  let packages =
    packages::collect(folder, manager, located.config.style, pending)?;
  let (current, record) =
    current::current(project, &located.theme_file, &located.record_file)?;
  let input = Input {
    config: located.config,
    config_folder: located.config_folder,
    workspace: chosen.workspace,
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

/// Installs the chosen components and both codemods into `folder`.
fn install(
  runner: &Runner,
  folder: &Path,
  manager: PackageManager,
  manifest: &Catalogue,
  components: &[(PackageName, &Release)],
) -> Result<(Codemod, Codemod), AddError> {
  let relative = manifest.codemod(RELATIVE)?.clone();
  let internal = manifest.codemod(INTERNAL)?.clone();
  let specs = components
    .iter()
    .map(|(_, release)| release.spec())
    .chain([relative.release.spec()])
    .collect::<Result<Vec<_>, _>>()?;
  manager.install(runner, folder, &internal.release.spec()?, &specs)?;
  Ok((relative, internal))
}
