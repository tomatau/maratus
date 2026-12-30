//! What `add` may write without losing the person's work.

mod decision;

use crate::domains::placement::ProjectPath;
use crate::domains::record::Record;
use crate::utils::paths;
use decision::{Decision, decide};
use std::path::{Path, PathBuf};

pub struct Planned {
  pub path: ProjectPath,
  /// The package the file comes from.
  pub package: String,
  pub incoming: Vec<u8>,
  /// What the project holds at `path`, if anything.
  pub on_disk: Option<Vec<u8>>,
}

/// Only [`change`] builds one, so a blocked file cannot be written.
pub struct Change {
  writes: Vec<Write>,
  record: Record,
}

struct Write {
  path: ProjectPath,
  key: String,
  package: String,
  contents: Vec<u8>,
  on_disk: Option<Vec<u8>>,
}

#[derive(Debug, thiserror::Error)]
pub enum ChangeError {
  #[error("cannot record the path {}", .0.display())]
  Path(PathBuf),
  /// Every file that stops the change.
  #[error("files would be lost")]
  Blocked(Vec<PathBuf>),
}

/// Settles each file against `record`, which lives in `folder`.
pub fn change(
  mut record: Record,
  folder: &Path,
  files: Vec<Planned>,
  overwrite: bool,
) -> Result<Change, ChangeError> {
  let mut writes = Vec::new();
  let mut blocked = Vec::new();
  for file in files {
    let path = file.path.path();
    let key = paths::slash(&paths::relative(path, folder))
      .ok_or_else(|| ChangeError::Path(path.into()))?;
    match decide(&record, &key, &file, overwrite) {
      Decision::Write => writes.push(Write::new(key, file)),
      Decision::Adopt => adopt(&mut record, key, &file),
      Decision::Block => blocked.push(path.into()),
      Decision::Leave => {}
    }
  }
  if !blocked.is_empty() {
    return Err(ChangeError::Blocked(blocked));
  }
  Ok(Change { writes, record })
}

/// Records a file that already holds the incoming text.
fn adopt(record: &mut Record, key: String, file: &Planned) {
  // The first owner keeps a file that two packages ship alike.
  let owner = record.owner(&key).unwrap_or(&file.package).to_owned();
  // What is on disk hashes as the incoming text does.
  record.set_file(key, owner, &file.incoming, &file.incoming);
}

impl Write {
  fn new(key: String, file: Planned) -> Self {
    Self {
      path: file.path,
      key,
      package: file.package,
      contents: file.incoming,
      on_disk: file.on_disk,
    }
  }
}

impl Change {
  /// Each file's path, what to write there, and what was there.
  pub fn writes(&self) -> impl Iterator<Item = (&Path, &[u8], Option<&[u8]>)> {
    self.writes.iter().map(|write| {
      let on_disk = write.on_disk.as_deref();
      (write.path.path(), write.contents.as_slice(), on_disk)
    })
  }

  /// Each file to write, after the package it comes from.
  pub fn files(&self) -> impl Iterator<Item = (&str, &Path)> {
    self
      .writes
      .iter()
      .map(|write| (write.package.as_str(), write.path.path()))
  }

  /// The record to save, where `on_disk` reads back a written file, which
  /// formatting may have changed.
  pub fn into_record<E>(
    mut self,
    mut on_disk: impl FnMut(&Path) -> Result<Vec<u8>, E>,
  ) -> Result<Record, E> {
    for write in self.writes {
      let left = on_disk(write.path.path())?;
      let (key, package) = (write.key, write.package);
      self.record.set_file(key, package, &write.contents, &left);
    }
    Ok(self.record)
  }
}
