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
  /// A symlink, and what it leads to, which can be another.
  Link {
    to: PathBuf,
    behind: Box<Held>,
  },
}

pub struct Contents {
  pub bytes: Vec<u8>,
  pub permissions: fs::Permissions,
}

pub fn hold(path: &Path) -> io::Result<Held> {
  // Follows every link first, so that a loop of them fails here.
  let found = contents(path)?;
  if !is_link(path) {
    return Ok(found.map_or(Held::Nothing, Held::File));
  }
  let to = fs::read_link(path)?;
  let behind = Box::new(hold(&target(path, &to)?)?);
  Ok(Held::Link { to, behind })
}

/// Where `link` leads. Its folder is resolved first, or Windows would take a
/// `..` in `to` back out of a linked folder's name rather than the folder.
fn target(link: &Path, to: &Path) -> io::Result<PathBuf> {
  Ok(fs::canonicalize(link.parent().unwrap_or(link))?.join(to))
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
      put_back(&target(path, &to)?, *behind)
    }
  }
}
