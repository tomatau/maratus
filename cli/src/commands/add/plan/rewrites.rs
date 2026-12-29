use super::{Body, PlanError, StagedFile};
use crate::clients::codemods::{CodemodRunner, FileOption, Options, PackageOption, SourceFile};
use crate::commands::add::{AddError, gather::Input};
use crate::domains::{
    catalogue::Codemod,
    imports,
    package::{Kind, PackageName},
    placement::Placement,
};
use crate::utils::paths::slash;
use std::collections::{BTreeMap, BTreeSet};
use std::path::Path;

pub fn relative(
    runner: &CodemodRunner<'_>,
    codemod: &Codemod,
    placement: &Placement<'_>,
    staged: &mut BTreeMap<PackageName, Vec<StagedFile<'_>>>,
) -> Result<(), AddError> {
    for (name, files) in staged {
        if !files.iter().any(|file| file.has_relative_import) {
            continue;
        }
        let base = placement.destination(name);
        let mut request = Vec::new();
        let mut graph = Vec::new();
        for file in files.iter() {
            let path = wire(file.source.path())?;
            let rewritten = relative_to(file.destination.path(), &base)?;
            if let Body::Script(source_text) = &file.body {
                request.push(SourceFile {
                    path: path.clone(),
                    source_text: source_text.clone(),
                });
            }
            graph.push(FileOption {
                path,
                rewritten_path: rewritten,
                file_name_kind: file.naming,
            });
        }
        let mut reply = runner.rewrite(
            &codemod.release.package,
            &codemod.export_name,
            request,
            Options::Relative { files: graph },
        )?;
        for file in files {
            if let Some(source_text) = reply.remove(&wire(file.source.path())?) {
                file.body = Body::Script(source_text);
            }
        }
    }
    Ok(())
}

pub fn internal(
    runner: &CodemodRunner<'_>,
    input: &Input,
    project: &Path,
    placement: &Placement<'_>,
    staged: &mut BTreeMap<PackageName, Vec<StagedFile<'_>>>,
) -> Result<(), AddError> {
    let mut used_packages = BTreeSet::new();
    let mut scripts = Vec::new();
    let fetched: BTreeMap<_, _> = input
        .packages
        .iter()
        .map(|package| (&package.name, package))
        .collect();
    for (name, files) in staged {
        let available: BTreeMap<_, _> = fetched[name]
            .dependencies
            .internal()?
            .into_iter()
            .map(|name| (name.imported_as(), name))
            .collect();
        for file in files {
            let Body::Script(text) = &file.body else {
                continue;
            };
            let specifiers = imports::inspect(text).imports;
            let used = imports::internal(file.destination.path(), &specifiers, &available)?;
            if !used.is_empty() {
                used_packages.extend(used.into_iter().cloned());
                scripts.push(file);
            }
        }
    }
    if scripts.is_empty() {
        return Ok(());
    }
    let destinations: Vec<_> = used_packages
        .iter()
        .map(|name| placement.destination(name))
        .collect();
    let anchor = project
        .ancestors()
        .find(|root| {
            destinations.iter().all(|path| path.starts_with(root))
                && scripts
                    .iter()
                    .all(|file| file.destination.path().starts_with(root))
        })
        .ok_or_else(|| PlanError::WirePath(placement.components.clone()))?;
    let mut packages = Vec::new();
    for package in input
        .packages
        .iter()
        .filter(|package| used_packages.contains(&package.name))
    {
        let name = &package.name;
        let file_names = match name.kind {
            Kind::Component => BTreeMap::from([
                ("components", input.config.filenames.components),
                ("hooks", input.config.filenames.hooks),
            ]),
            Kind::Lib => BTreeMap::from([("lib", input.config.filenames.lib)]),
        };
        packages.push(PackageOption {
            package_name: name.name.clone(),
            import_package_name: (name.kind == Kind::Component).then(|| name.imported_as()),
            source_dir: wire(&package.source)?,
            destination_dir: relative_to(&placement.destination(name), anchor)?,
            barrel: placement.barrel(name.kind),
            file_names,
        });
    }
    let request = scripts
        .iter()
        .filter_map(|file| {
            let Body::Script(source_text) = &file.body else {
                return None;
            };
            Some(
                relative_to(file.destination.path(), anchor).map(|path| SourceFile {
                    path,
                    source_text: source_text.clone(),
                }),
            )
        })
        .collect::<Result<_, _>>()?;
    let codemod = &input.internal;
    let mut reply = runner.rewrite(
        &codemod.release.package,
        &codemod.export_name,
        request,
        Options::Internal { packages },
    )?;
    for file in scripts {
        let path = relative_to(file.destination.path(), anchor)?;
        file.body = Body::Script(
            reply
                .remove(&path)
                .expect("the reply covers exactly the requested files"),
        );
    }
    Ok(())
}

fn relative_to(path: &Path, anchor: &Path) -> Result<String, PlanError> {
    let relative = path
        .strip_prefix(anchor)
        .map_err(|_| PlanError::WirePath(path.into()))?;
    wire(if relative.as_os_str().is_empty() {
        Path::new(".")
    } else {
        relative
    })
}

fn wire(path: &Path) -> Result<String, PlanError> {
    slash(path).ok_or_else(|| PlanError::WirePath(path.into()))
}
