#![expect(
  clippy::disallowed_methods,
  reason = "this is where the CLI puts files back"
)]

//! What files held before a change, to put back if the change fails.

mod held;

use held::{Held, hold, put_back, remove};
use std::collections::{BTreeMap, BTreeSet};
use std::path::{Path, PathBuf};
use std::{fs, io};

/// A change that failed, and was undone as far as it could be.
pub struct Undone<E> {
  pub error: E,
  /// Each file that could not be put back, and why.
  pub left: Vec<(PathBuf, io::Error)>,
}

/// Puts `paths` back as they were unless `change` succeeds, so that no early
/// return inside it can forget to.
pub fn restoring<T, E: From<SnapshotError>>(
  paths: Vec<PathBuf>,
  change: impl FnOnce() -> Result<T, E>,
) -> Result<T, Undone<E>> {
  let snapshot = Snapshot::take(paths).map_err(|error| Undone {
    error: error.into(),
    left: Vec::new(),
  })?;
  change().map_err(|error| Undone {
    error,
    left: snapshot.restore(),
  })
}

struct Snapshot {
  /// Nothing for a file that was not there.
  files: BTreeMap<PathBuf, Option<Held>>,
  missing_folders: BTreeSet<PathBuf>,
}

#[derive(Debug, thiserror::Error)]
#[error("cannot keep a copy of {}: {source}", path.display())]
pub struct SnapshotError {
  path: PathBuf,
  source: io::Error,
}

impl Snapshot {
  fn take(paths: Vec<PathBuf>) -> Result<Self, SnapshotError> {
    let mut snapshot = Self {
      files: BTreeMap::new(),
      missing_folders: BTreeSet::new(),
    };
    for path in paths {
      let held = hold(&path).map_err(|source| SnapshotError {
        path: path.clone(),
        source,
      })?;
      if held.is_none() {
        let folders = path.ancestors().skip(1);
        let missing = folders.take_while(|folder| !folder.exists());
        snapshot.missing_folders.extend(missing.map(Path::to_owned));
      }
      snapshot.files.insert(path, held);
    }
    Ok(snapshot)
  }

  fn restore(self) -> Vec<(PathBuf, io::Error)> {
    let mut left = Vec::new();
    for (path, held) in self.files {
      let restored = match held {
        Some(held) => put_back(&path, held),
        None => remove(&path),
      };
      if let Err(error) = restored {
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
