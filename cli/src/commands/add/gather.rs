use super::{AddError, Options};
use crate::clients::codemods::{INTERNAL, RELATIVE};
use crate::clients::package_manager::PackageManager;
use crate::config::Config;
use crate::domains::catalogue::{Catalogue, Codemod, MANIFEST_PACKAGE};
use crate::domains::package::{Dependencies, PackageName, PackagePath};
use crate::utils::files;
use crate::utils::paths::clean;
use crate::utils::process::Runner;
use std::collections::{BTreeSet, VecDeque};
use std::path::{Path, PathBuf};

pub struct Input {
    pub config: Config,
    pub config_folder: PathBuf,
    pub workspace: tempfile::TempDir,
    pub manager: PackageManager,
    pub packages: Vec<FetchedPackage>,
    pub project_dependencies: Dependencies,
    pub relative: Codemod,
    pub internal: Codemod,
}

pub struct FetchedPackage {
    pub name: PackageName,
    pub source: PathBuf,
    pub dependencies: Dependencies,
    pub files: Vec<(PackagePath, Vec<u8>)>,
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
    if options.names.is_empty() {
        return Err(AddError::NoNames);
    }

    let project_dependencies = match files::read(&project.join("package.json"))? {
        Some(text) => parse_dependencies(project, &text)?,
        None => Dependencies::default(),
    };
    let manager = PackageManager::detect(project)?;
    let workspace = files::workspace(project)?;
    let folder = workspace.path();
    manager.prepare(folder)?;
    manager.install(runner, folder, MANIFEST_PACKAGE, &[])?;
    let manifest_path = folder
        .join(manager.package_path(folder, MANIFEST_PACKAGE)?)
        .join("dist/index.json");
    let manifest = Catalogue::parse(&read_required(&manifest_path)?)?;
    let components = manifest.components(&options.names)?;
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
        relative,
        internal,
    })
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
        let package_json = folder.join(&root).join("package.json");
        let dependencies = parse_dependencies(&folder.join(&root), &read_required(&package_json)?)?;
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
            files,
        });
    }
    Ok(packages)
}

fn read_required(path: &Path) -> Result<String, AddError> {
    files::read(path)?.ok_or_else(|| AddError::MissingFile(path.to_owned()))
}

fn parse_dependencies(folder: &Path, text: &str) -> Result<Dependencies, AddError> {
    serde_json::from_str(text)
        .map_err(|error| AddError::PackageJson(folder.join("package.json"), error))
}
