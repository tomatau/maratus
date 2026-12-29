#![expect(
  clippy::disallowed_methods,
  reason = "this is where the CLI puts files back"
)]

//! One path, as it was.

use super::disk::{fill, relink, remove};
use crate::utils::files::is_link;
use std::path::{Path, PathBuf};
use std::{fs, io};

pub enum Held {
  Nothing,
  File(Contents),
  /// A symlink, and the file behind it. A dangling one has none.
  Link {
    to: PathBuf,
    behind: Option<Contents>,
  },
}

pub struct Contents {
  pub bytes: Vec<u8>,
  pub permissions: fs::Permissions,
}

pub fn hold(path: &Path) -> io::Result<Held> {
  if is_link(path) {
    return Ok(Held::Link {
      to: fs::read_link(path)?,
      behind: contents(path)?,
    });
  }
  Ok(contents(path)?.map_or(Held::Nothing, Held::File))
}

/// Follows links.
fn contents(path: &Path) -> io::Result<Option<Contents>> {
  match fs::metadata(path) {
    Ok(found) => Ok(Some(Contents {
      bytes: fs::read(path)?,
      permissions: found.permissions(),
    })),
    Err(error) if is_missing(&error) => Ok(None),
    Err(error) => Err(error),
  }
}

pub fn is_missing(error: &io::Error) -> bool {
  matches!(
    error.kind(),
    io::ErrorKind::NotFound | io::ErrorKind::NotADirectory
  )
}

pub fn put_back(path: &Path, held: Held) -> io::Result<()> {
  match held {
    Held::Nothing => remove(path),
    Held::File(held) => {
      // Writing through a link that took its place would change another file.
      if is_link(path) {
        fs::remove_file(path)?;
      }
      fill(path, held)
    }
    Held::Link { to, behind } => {
      relink(path, &to)?;
      match behind {
        Some(held) => fill(path, held),
        None => remove(&path.parent().unwrap_or(path).join(to)),
      }
    }
  }
}
