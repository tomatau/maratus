#![expect(
  clippy::disallowed_methods,
  reason = "this is where the CLI puts files back"
)]

//! What files held before a change, to put back if the change fails.

mod disk;
mod held;

use held::{Held, hold, put_back};
use std::collections::{BTreeMap, BTreeSet};
use std::path::{Path, PathBuf};
use std::{fs, io};

/// A change that failed, and was undone as far as it could be.
pub struct Undone<E> {
  pub error: E,
  /// Each file that could not be put back, and why.
  pub left: Vec<(PathBuf, io::Error)>,
}

/// Puts each path that `change` keeps back as it was unless `change` succeeds,
/// so that no early return inside it can forget to.
pub fn restoring<T, E>(
  change: impl FnOnce(&mut Snapshot) -> Result<T, E>,
) -> Result<T, Undone<E>> {
  let mut snapshot = Snapshot::default();
  change(&mut snapshot).map_err(|error| Undone {
    error,
    left: snapshot.restore(),
  })
}

#[derive(Default)]
pub struct Snapshot {
  files: BTreeMap<PathBuf, Held>,
  missing_folders: BTreeSet<PathBuf>,
}

#[derive(Debug, thiserror::Error)]
#[error("cannot keep a copy of {}: {source}", path.display())]
pub struct SnapshotError {
  path: PathBuf,
  source: io::Error,
}

impl Snapshot {
  /// Holds what `path` is now. The first copy of a path is the one that stays.
  pub fn keep(&mut self, path: &Path) -> Result<(), SnapshotError> {
    if self.files.contains_key(path) {
      return Ok(());
    }
    let held = hold(path).map_err(|source| SnapshotError {
      path: path.into(),
      source,
    })?;
    if let Held::Nothing = held {
      let folders = path.ancestors().skip(1);
      let missing = folders.take_while(|folder| !folder.exists());
      self.missing_folders.extend(missing.map(Path::to_owned));
    }
    self.files.insert(path.into(), held);
    Ok(())
  }

  fn restore(self) -> Vec<(PathBuf, io::Error)> {
    let mut left = Vec::new();
    for (path, held) in self.files {
      if let Err(error) = put_back(&path, held) {
        left.push((path, error));
      }
    }
    // Deepest first. One that now holds something else stays.
    for folder in self.missing_folders.iter().rev() {
      let _ = fs::remove_dir(folder);
    }
    left
  }
}
