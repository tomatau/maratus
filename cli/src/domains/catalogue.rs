use crate::domains::package::{Kind, PackageName};
use serde::Deserialize;
use std::collections::{BTreeMap, BTreeSet};

const SUPPORTED_VERSION: u32 = 1;
pub const MANIFEST_PACKAGE: &str = "@maratus/manifest";

#[derive(Deserialize)]
pub struct Catalogue {
    components: BTreeMap<String, Release>,
    codemods: BTreeMap<String, Codemod>,
}

#[derive(Clone, Deserialize)]
pub struct Release {
    pub package: String,
    version: String,
}

#[derive(Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Codemod {
    #[serde(flatten)]
    pub release: Release,
    pub export_name: String,
}

#[derive(Debug, thiserror::Error)]
pub enum CatalogueError {
    #[error("cannot read Maratus manifest: {0}")]
    Read(serde_json::Error),
    #[error(
        "manifest version {0} is newer than this CLI supports; upgrade with `npm install -g @maratus/cli@latest`"
    )]
    NewVersion(u32),
    #[error("unknown component '{0}'")]
    UnknownComponent(String),
    #[error("manifest does not list the {0} codemod")]
    MissingCodemod(&'static str),
    #[error("invalid manifest release for '{0}'")]
    InvalidRelease(String),
}

impl Catalogue {
    pub fn parse(text: &str) -> Result<Self, CatalogueError> {
        #[derive(Deserialize)]
        struct Version {
            version: u32,
        }
        let version: Version = serde_json::from_str(text).map_err(CatalogueError::Read)?;
        if version.version > SUPPORTED_VERSION {
            return Err(CatalogueError::NewVersion(version.version));
        }
        serde_json::from_str(text).map_err(CatalogueError::Read)
    }

    pub fn components(
        &self,
        names: &[String],
    ) -> Result<Vec<(PackageName, &Release)>, CatalogueError> {
        names
            .iter()
            .collect::<BTreeSet<_>>()
            .into_iter()
            .map(|name| {
                let release = self
                    .components
                    .get(name)
                    .ok_or_else(|| CatalogueError::UnknownComponent(name.clone()))?;
                if release.package.strip_prefix("@maratus-registry/") != Some(name) {
                    return Err(CatalogueError::InvalidRelease(release.package.clone()));
                }
                let name = PackageName {
                    kind: Kind::Component,
                    name: name.clone(),
                };
                Ok((name, release))
            })
            .collect()
    }

    pub fn names(&self) -> Vec<String> {
        self.components.keys().cloned().collect()
    }

    pub fn codemod(&self, name: &'static str) -> Result<&Codemod, CatalogueError> {
        self.codemods
            .get(name)
            .ok_or(CatalogueError::MissingCodemod(name))
    }
}

impl Release {
    pub fn spec(&self) -> Result<String, CatalogueError> {
        let name = self
            .package
            .strip_prefix("@maratus-registry/")
            .or_else(|| self.package.strip_prefix("@maratus-codemod/"));
        if name.is_some_and(package_segment)
            && self.version.starts_with(|c: char| c.is_ascii_digit())
            && self
                .version
                .bytes()
                .all(|c| c.is_ascii_alphanumeric() || b".-+".contains(&c))
        {
            Ok(format!("{}@{}", self.package, self.version))
        } else {
            Err(CatalogueError::InvalidRelease(self.package.clone()))
        }
    }
}

pub fn package_segment(name: &str) -> bool {
    name.starts_with(|c: char| c.is_ascii_lowercase() || c.is_ascii_digit())
        && name
            .bytes()
            .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || b"-_".contains(&c))
}
