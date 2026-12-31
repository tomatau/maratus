mod contents;
mod inspect;
mod list;
mod safety;

pub use contents::{read, read_bytes, read_bytes_if_present, write};
pub use inspect::{exists, is_file, is_link};
pub use list::{folders, tree};
pub use safety::{check_destination, workspace};

use std::io;
use std::path::PathBuf;

#[derive(Debug, thiserror::Error)]
pub enum FilesError {
  #[error("cannot inspect {}: {source}", path.display())]
  Inspect { path: PathBuf, source: io::Error },
  #[error("cannot read {}: {source}", path.display())]
  Read { path: PathBuf, source: io::Error },
  #[error("cannot use {} for temporary files: {source}", path.display())]
  Temp { path: PathBuf, source: io::Error },
  #[error(
    "cannot use {} for temporary files: it is inside the project",
    .0.display()
  )]
  TempInProject(PathBuf),
  #[error("cannot copy through {}: it is not a plain {needs}", path.display())]
  NotPlain { path: PathBuf, needs: &'static str },
  #[error("cannot copy to {}: it is outside {}", path.display(), base.display())]
  Outside { path: PathBuf, base: PathBuf },
  #[error("cannot list the folders in {}: {source}", path.display())]
  List { path: PathBuf, source: io::Error },
  #[error("cannot create the folder {}: {source}", path.display())]
  CreateFolder { path: PathBuf, source: io::Error },
  #[error("cannot write {}: {source}", path.display())]
  Write { path: PathBuf, source: io::Error },
}
