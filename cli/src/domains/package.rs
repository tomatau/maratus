use crate::config::Style;
use crate::domains::catalogue::package_segment;
use serde::Deserialize;
use std::collections::{BTreeMap, BTreeSet};
use std::path::{Path, PathBuf};

#[derive(Clone, Copy, Eq, Ord, PartialEq, PartialOrd)]
pub enum Kind {
    Component,
    Lib,
}

#[derive(Clone, Eq, Ord, PartialEq, PartialOrd)]
pub struct PackageName {
    pub kind: Kind,
    pub name: String,
}

impl PackageName {
    pub fn installed_as(&self) -> String {
        let prefix = match self.kind {
            Kind::Component => "@maratus-registry",
            Kind::Lib => "@maratus-lib",
        };
        format!("{prefix}/{}", self.name)
    }

    pub fn imported_as(&self) -> String {
        match self.kind {
            Kind::Component => format!("@maratus-component/{}", self.name),
            Kind::Lib => self.installed_as(),
        }
    }

    pub fn source_folder(&self, style: Style) -> &'static str {
        match self.kind {
            Kind::Lib => "src",
            Kind::Component => match style {
                Style::CssFiles => "css-files",
                Style::CssModules => "css-modules",
                Style::TailwindCss => "tailwind-css",
            },
        }
    }
}

#[derive(Default, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Dependencies {
    dependencies: BTreeMap<String, String>,
    peer_dependencies: BTreeMap<String, String>,
    optional_dependencies: BTreeMap<String, String>,
}

impl Dependencies {
    pub fn internal(&self) -> Result<BTreeSet<PackageName>, PackageError> {
        self.dependencies
            .keys()
            .chain(self.optional_dependencies.keys())
            .filter_map(|name| {
                let (kind, segment) = if let Some(name) = name.strip_prefix("@maratus-registry/") {
                    (Kind::Component, name)
                } else {
                    (Kind::Lib, name.strip_prefix("@maratus-lib/")?)
                };
                Some(if package_segment(segment) {
                    Ok(PackageName {
                        kind,
                        name: segment.to_owned(),
                    })
                } else {
                    Err(PackageError::InvalidName(name.clone()))
                })
            })
            .collect()
    }

    pub fn declares(&self, name: &str) -> bool {
        self.range(name).is_some()
    }

    /// A peer range is the one the package asks of the project, so it wins.
    pub fn range(&self, name: &str) -> Option<&str> {
        [
            &self.peer_dependencies,
            &self.dependencies,
            &self.optional_dependencies,
        ]
        .into_iter()
        .find_map(|ranges| ranges.get(name))
        .map(String::as_str)
    }
}

/// What the project's own `package.json` already has.
#[derive(Default, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct ProjectDependencies {
    dependencies: BTreeMap<String, String>,
    dev_dependencies: BTreeMap<String, String>,
    peer_dependencies: BTreeMap<String, String>,
    optional_dependencies: BTreeMap<String, String>,
}

impl ProjectDependencies {
    pub fn declares(&self, name: &str) -> bool {
        [
            &self.dependencies,
            &self.dev_dependencies,
            &self.peer_dependencies,
            &self.optional_dependencies,
        ]
        .into_iter()
        .any(|ranges| ranges.contains_key(name))
    }
}

/// The npm packages to install, with one range for each name.
#[derive(Default)]
pub struct Additions<'a>(BTreeMap<String, (&'a str, &'a PackageName)>);

impl<'a> Additions<'a> {
    pub fn require(
        &mut self,
        name: &str,
        range: &'a str,
        by: &'a PackageName,
    ) -> Result<(), RangeConflict> {
        match self.0.get(name) {
            Some(&(first, first_by)) if first != range => Err(RangeConflict {
                name: name.to_owned(),
                first: format!("{} declares {first}", first_by.installed_as()),
                second: format!("{} declares {range}", by.installed_as()),
            }),
            Some(_) => Ok(()),
            None => {
                self.0.insert(name.to_owned(), (range, by));
                Ok(())
            }
        }
    }

    pub fn specs(self) -> Vec<String> {
        self.0
            .into_iter()
            .map(|(name, (range, _))| format!("{name}@{range}"))
            .collect()
    }
}

#[derive(Debug, thiserror::Error)]
#[error("cannot choose a range for {name}: {first}, and {second}")]
pub struct RangeConflict {
    name: String,
    first: String,
    second: String,
}

#[derive(Debug, thiserror::Error)]
pub enum PackageError {
    #[error("invalid internal package name '{0}'")]
    InvalidName(String),
    #[error("invalid package path {}", .0.display())]
    InvalidPath(PathBuf),
}

#[derive(Clone, Eq, Ord, PartialEq, PartialOrd)]
pub struct PackagePath(PathBuf);

impl PackagePath {
    pub fn new(path: PathBuf) -> Result<Self, PackageError> {
        if !path.as_os_str().is_empty()
            && path.components().all(|part| {
                if let std::path::Component::Normal(name) = part {
                    name.to_str()
                        .is_some_and(|name| !name.contains(['\\', ':']))
                } else {
                    false
                }
            })
        {
            Ok(Self(path))
        } else {
            Err(PackageError::InvalidPath(path))
        }
    }

    pub fn path(&self) -> &Path {
        &self.0
    }

    pub fn is_test(&self) -> bool {
        let name = self.0.file_name().unwrap_or_default().to_string_lossy();
        name.split('.')
            .skip(1)
            .any(|part| matches!(part, "test" | "test-d" | "spec" | "cy"))
    }

    pub fn is_barrel(&self) -> bool {
        self.0
            .file_name()
            .and_then(|name| name.to_str())
            .is_some_and(|name| matches!(name, "index.ts" | "index.tsx"))
    }
}
