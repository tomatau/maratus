use crate::config::{Config, FileNaming, Layout};
use crate::domains::package::{Kind, PackageName, PackagePath};
use crate::domains::theme;
use crate::utils::paths::clean;
use std::collections::BTreeSet;
use std::path::{Path, PathBuf};

pub struct Placement<'a> {
    config: &'a Config,
    pub components: PathBuf,
    pub libs: PathBuf,
}

impl<'a> Placement<'a> {
    pub fn new(config: &'a Config, config_folder: &Path) -> Self {
        let source = Path::new(&config.src_dir);
        let root = |path: &str| {
            let path = Path::new(path);
            let under_source = path.is_absolute() || path.starts_with(source);
            let base = if under_source {
                config_folder.to_owned()
            } else {
                config_folder.join(source)
            };
            clean(&base.join(path))
        };
        Self {
            config,
            components: root(&config.components_dir),
            libs: root(&config.lib_dir),
        }
    }

    pub fn package_root(&self, kind: Kind) -> &Path {
        match kind {
            Kind::Component => &self.components,
            Kind::Lib => &self.libs,
        }
    }

    pub fn destination(&self, package: &PackageName) -> PathBuf {
        let root = self.package_root(package.kind);
        match (package.kind, self.config.layout.kind) {
            (Kind::Component, Layout::Flat) => root.to_owned(),
            (Kind::Component, Layout::Nested) | (Kind::Lib, _) => root.join(&package.name),
        }
    }

    pub fn barrel(&self, kind: Kind) -> bool {
        self.config.layout.barrel
            && match (kind, self.config.layout.kind) {
                (Kind::Component, Layout::Flat) => false,
                (Kind::Lib, _) | (Kind::Component, Layout::Nested) => true,
            }
    }

    pub fn naming(&self, kind: Kind, exports_hook: bool) -> FileNaming {
        match kind {
            Kind::Component if exports_hook => self.config.filenames.hooks,
            Kind::Component => self.config.filenames.components,
            Kind::Lib => self.config.filenames.lib,
        }
    }
}

/// An absolute `themeDir` stands alone, and any other is under `srcDir`.
pub fn theme_file(config: &Config, config_folder: &Path) -> PathBuf {
    clean(
        &config_folder
            .join(&config.src_dir)
            .join(&config.theme_dir)
            .join(theme::FILE_NAME),
    )
}

pub struct ProjectPath(PathBuf);

#[derive(Debug, thiserror::Error)]
#[error("multiple files would use {}", .0.display())]
pub struct Collision(PathBuf);

/// Each path must be one file's alone, and none may be another's folder.
pub fn check_distinct<'a>(paths: impl IntoIterator<Item = &'a Path>) -> Result<(), Collision> {
    let mut seen = BTreeSet::new();
    for path in paths {
        if !seen.insert(path) {
            return Err(Collision(path.into()));
        }
    }
    let nested = seen
        .iter()
        .find(|path| path.ancestors().skip(1).any(|parent| seen.contains(parent)));
    match nested {
        Some(path) => Err(Collision(path.to_path_buf())),
        None => Ok(()),
    }
}

impl ProjectPath {
    pub fn new(
        placement: &Placement<'_>,
        package: &PackageName,
        path: &PackagePath,
        kind: FileNaming,
    ) -> Self {
        Self(
            placement
                .destination(package)
                .join(renamed(package, path, kind)),
        )
    }

    pub fn path(&self) -> &Path {
        &self.0
    }
}

fn renamed(package: &PackageName, path: &PackagePath, naming: FileNaming) -> PathBuf {
    let path = path.path();
    let base = path
        .file_name()
        .and_then(|value| value.to_str())
        .expect("validated package path");
    let changed = match naming {
        FileNaming::KebabCase => {
            let (stem, ext) = base.rsplit_once('.').unwrap_or((base, ""));
            if stem == "index" || stem.is_empty() {
                return path.to_owned();
            }
            let mut name = kebab_case(stem);
            if base.contains('.') {
                name.push('.');
                name.push_str(ext);
            }
            name
        }
        FileNaming::MatchExport if package.kind == Kind::Component => {
            let suffix = [".module.css", ".css"].into_iter().find(|suffix| {
                base.strip_suffix(suffix).is_some_and(|stem| {
                    stem == package.name || stem == package.name.replace('-', "")
                })
            });
            let Some(suffix) = suffix else {
                return path.to_owned();
            };
            let title: String = package
                .name
                .split('-')
                .filter(|part| !part.is_empty())
                .map(|part| part[..1].to_ascii_uppercase() + &part[1..])
                .collect();
            title + suffix
        }
        FileNaming::MatchExport => return path.to_owned(),
    };
    path.with_file_name(changed)
}

fn kebab_case(name: &str) -> String {
    let mut result = String::with_capacity(name.len());
    for c in name.chars() {
        if c.is_ascii_uppercase() && !result.is_empty() {
            result.push('-');
        }
        result.push(c.to_ascii_lowercase());
    }
    result
}
