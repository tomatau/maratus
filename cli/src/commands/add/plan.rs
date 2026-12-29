mod rewrites;

use super::{
    AddError,
    gather::{FetchedPackage, Input},
};
use crate::clients::codemods::{CodemodRunner, RUNNER_PACKAGE};
use crate::config::FileNaming;
use crate::domains::{
    imports::{self, ImportError},
    package::{PackageName, PackagePath},
    placement::{self, Placement, ProjectPath},
};
use crate::utils::{files, process::Runner};
use std::collections::{BTreeMap, BTreeSet};
use std::path::{Path, PathBuf};

pub struct Plan {
    pub files: Vec<(ProjectPath, Vec<u8>)>,
    pub missing_dependencies: BTreeSet<String>,
}

struct StagedFile<'a> {
    source: &'a PackagePath,
    destination: ProjectPath,
    naming: FileNaming,
    has_relative_import: bool,
    body: Body,
}

enum Body {
    Script(String),
    Asset(Vec<u8>),
}

pub fn plan(runner: &Runner, project: &Path, input: &Input) -> Result<Plan, AddError> {
    let placement = Placement::new(&input.config, &input.config_folder);
    let mut staged = BTreeMap::new();
    for package in &input.packages {
        let entries = stage_package(&placement, package)?;
        for file in &entries {
            let root = placement.package_root(package.name.kind);
            files::check_destination(root, file.destination.path())?;
        }
        staged.insert(package.name.clone(), entries);
    }
    placement::check_distinct(
        staged
            .values()
            .flatten()
            .map(|file| file.destination.path()),
    )?;

    let workspace = input.workspace.path();
    let runner_package = input.manager.package_path(workspace, RUNNER_PACKAGE)?;
    let codemods = CodemodRunner {
        runner,
        folder: workspace,
        runner_package: &runner_package,
    };
    rewrites::relative(&codemods, &input.relative, &placement, &mut staged)?;
    rewrites::internal(&codemods, input, project, &placement, &mut staged)?;
    let missing_dependencies = missing_dependencies(input, &staged)?;
    let files = staged
        .into_values()
        .flatten()
        .map(|file| {
            let bytes = match file.body {
                Body::Script(text) => text.into_bytes(),
                Body::Asset(bytes) => bytes,
            };
            (file.destination, bytes)
        })
        .collect();
    Ok(Plan {
        files,
        missing_dependencies,
    })
}

fn stage_package<'a>(
    placement: &Placement<'_>,
    package: &'a FetchedPackage,
) -> Result<Vec<StagedFile<'a>>, PlanError> {
    package
        .files
        .iter()
        .filter(|(path, _)| placement.barrel(package.name.kind) || !path.is_barrel())
        .map(|(path, bytes)| {
            let (body, exports_hook, has_relative_import) = if imports::is_source(path.path()) {
                let text = std::str::from_utf8(bytes).map_err(|error| {
                    PlanError::SourceText(package.source.join(path.path()), error)
                })?;
                let source = imports::inspect(text);
                let has_relative = source.imports.iter().any(|name| imports::is_relative(name));
                (
                    Body::Script(text.to_owned()),
                    source.exports_hook,
                    has_relative,
                )
            } else {
                (Body::Asset(bytes.clone()), false, false)
            };
            let naming = placement.naming(package.name.kind, exports_hook);
            let destination = ProjectPath::new(placement, &package.name, path, naming);
            Ok(StagedFile {
                source: path,
                destination,
                naming,
                has_relative_import,
                body,
            })
        })
        .collect()
}

/// Checks what the rewritten files import, and lists the npm packages that the
/// project does not declare.
fn missing_dependencies(
    input: &Input,
    staged: &BTreeMap<PackageName, Vec<StagedFile<'_>>>,
) -> Result<BTreeSet<String>, ImportError> {
    let written = staged
        .values()
        .flatten()
        .map(|file| file.destination.path())
        .collect();
    let mut missing = BTreeSet::new();
    for package in &input.packages {
        for file in &staged[&package.name] {
            let Body::Script(text) = &file.body else {
                continue;
            };
            let specifiers = imports::inspect(text).imports;
            let path = file.destination.path();
            let used = imports::external(path, &specifiers, &written, &package.dependencies)?;
            missing.extend(
                used.into_iter()
                    .filter(|name| !input.project_dependencies.declares(name))
                    .map(str::to_owned),
            );
        }
    }
    Ok(missing)
}

#[derive(Debug, thiserror::Error)]
pub enum PlanError {
    #[error("cannot read source file {}: {}", .0.display(), .1)]
    SourceText(PathBuf, std::str::Utf8Error),
    #[error("cannot express {} as a relative codemod path", .0.display())]
    WirePath(PathBuf),
}
