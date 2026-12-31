mod additions;
mod dependencies;
mod jsonc;
mod name;
mod path;
mod range;

pub use additions::Additions;
pub use dependencies::{Dependencies, ProjectDependencies};
pub use name::{
  CODEMOD_SCOPE, Kind, PackageName, REGISTRY_SCOPE, SEGMENT_RULE,
  package_segment,
};
pub use path::PackagePath;

#[derive(Debug, thiserror::Error)]
pub enum PackageError {
  #[error(
    "invalid dependency '{name}' in {package}: its name must {}",
    name::SEGMENT_RULE
  )]
  InvalidName { name: String, package: String },
  #[error(
    "invalid file path {} in {package}: use a non-empty relative UTF-8 path \
     with ordinary components and no '\\\\', ':' or leading '-' in any name",
    path.display()
  )]
  InvalidPath {
    path: std::path::PathBuf,
    package: String,
  },
  #[error("cannot choose a range for {name}: {first}, and {second}")]
  RangeConflict {
    name: String,
    first: String,
    second: String,
  },
  #[error(
    "cannot install '{spec}', which {by} declares: it needs an npm package \
     name and a version range"
  )]
  UnsafeSpec { spec: String, by: String },
}
