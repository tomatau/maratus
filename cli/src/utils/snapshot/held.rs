#![expect(
  clippy::disallowed_methods,
  reason = "this is where the CLI puts files back"
)]

//! One file, as it was.

use std::path::Path;
use std::{fs, io};

pub struct Held {
  contents: Vec<u8>,
  permissions: fs::Permissions,
}

pub fn hold(path: &Path) -> io::Result<Option<Held>> {
  match fs::metadata(path) {
    Ok(found) => Ok(Some(Held {
      contents: fs::read(path)?,
      permissions: found.permissions(),
    })),
    Err(error) if is_missing(&error) => Ok(None),
    Err(error) => Err(error),
  }
}

fn is_missing(error: &io::Error) -> bool {
  matches!(
    error.kind(),
    io::ErrorKind::NotFound | io::ErrorKind::NotADirectory
  )
}

/// Leaves an unchanged file alone, so that a read-only one is no failure.
pub fn put_back(path: &Path, held: Held) -> io::Result<()> {
  if fs::read(path).ok().as_ref() != Some(&held.contents) {
    if let Some(folder) = path.parent() {
      fs::create_dir_all(folder)?;
    }
    fs::write(path, &held.contents)?;
  }
  if fs::metadata(path)?.permissions() != held.permissions {
    fs::set_permissions(path, held.permissions)?;
  }
  Ok(())
}

/// A folder where no file was goes too, if it is empty.
pub fn remove(path: &Path) -> io::Result<()> {
  match fs::symlink_metadata(path) {
    Ok(found) if found.is_dir() => {
      let _ = fs::remove_dir(path);
      Ok(())
    }
    Ok(_) => fs::remove_file(path),
    Err(error) if is_missing(&error) => Ok(()),
    Err(error) => Err(error),
  }
}
