mod additions;
mod dependencies;
mod jsonc;
mod name;
mod path;
mod range;

pub use additions::Additions;
pub use dependencies::{Dependencies, ProjectDependencies};
pub use name::{Kind, PackageName};
pub use path::PackagePath;

#[derive(Debug, thiserror::Error)]
pub enum PackageError {
  #[error("invalid internal package name '{0}'")]
  InvalidName(String),
  #[error("invalid package path {}", .0.display())]
  InvalidPath(std::path::PathBuf),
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
