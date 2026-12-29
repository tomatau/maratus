use super::{AddError, Options};
use crate::clients::codemods::{INTERNAL, RELATIVE};
use crate::clients::package_manager::PackageManager;
use crate::config::Config;
use crate::domains::catalogue::{Catalogue, Codemod, MANIFEST_PACKAGE};
use crate::domains::package::{Dependencies, Kind, PackageName, PackagePath, ProjectDependencies};
use crate::domains::placement;
use crate::utils::files;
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
    pub relative: Codemod,
    pub internal: Codemod,
}

pub struct FetchedPackage {
    pub name: PackageName,
    pub source: PathBuf,
    pub dependencies: Dependencies,
    pub theme_tokens: Vec<String>,
    pub files: Vec<(PackagePath, Vec<u8>)>,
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
) -> Result<Input, AddError> {
    let config_file = clean(&project.join(config_file));
    let config_folder = config_file.parent().unwrap_or(project).to_owned();
    let text =
        files::read(&config_file)?.ok_or_else(|| AddError::MissingConfig(config_file.clone()))?;
    let config = Config::parse(&text).map_err(|error| AddError::Config(config_file, error))?;

    let package_json = project.join("package.json");
    let project_dependencies = match files::read(&package_json)? {
        Some(text) => parse_json(&package_json, &text)?,
        None => ProjectDependencies::default(),
    };
    let theme_file = placement::theme_file(&config, &config_folder);
    let theme = files::read(&theme_file)?;
    let manager = PackageManager::detect(project)?;
    let workspace = files::workspace(project)?;
    let folder = workspace.path();
    manager.prepare(folder)?;
    manager.install(runner, folder, MANIFEST_PACKAGE, &[])?;
    let manifest_path = folder
        .join(manager.package_path(folder, MANIFEST_PACKAGE)?)
        .join("dist/index.json");
    let manifest = Catalogue::parse(&read_required(&manifest_path)?)?;
    let names = if options.names.is_empty() {
        pick(manifest.names())?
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
    manager.install(runner, folder, &internal.release.spec()?, &specs)?;

    let pending = components.into_iter().map(|(name, _)| name).collect();
    let packages = collect_packages(folder, manager, &config, pending)?;
    Ok(Input {
        config,
        config_folder,
        workspace,
        manager,
        packages,
        project_dependencies,
        theme_file,
        theme,
        relative,
        internal,
    })
}

/// Asks which of the `available` components to add.
fn pick(available: Vec<String>) -> Result<Vec<String>, AddError> {
    if !terminal::is_interactive() {
        return Err(AddError::NoNames(available.join(", ")));
    }
    let picked = prompt::multi_select("Components to add", available)?;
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
        let dependencies: Dependencies = read_json(&folder.join(&root).join("package.json"))?;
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

fn parse_json<T: DeserializeOwned>(path: &Path, text: &str) -> Result<T, AddError> {
    serde_json::from_str(text).map_err(|error| AddError::Json(path.to_owned(), error))
}
