#![expect(
  clippy::disallowed_methods,
  reason = "this is where the CLI puts files back"
)]

//! One path, as it was.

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
  bytes: Vec<u8>,
  permissions: fs::Permissions,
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

fn is_missing(error: &io::Error) -> bool {
  matches!(
    error.kind(),
    io::ErrorKind::NotFound | io::ErrorKind::NotADirectory
  )
}

fn is_link(path: &Path) -> bool {
  fs::symlink_metadata(path).is_ok_and(|found| found.is_symlink())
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

/// Leaves an unchanged file alone.
fn fill(path: &Path, held: Contents) -> io::Result<()> {
  if fs::read(path).ok().as_ref() != Some(&held.bytes) {
    if let Some(folder) = path.parent() {
      fs::create_dir_all(folder)?;
    }
    make_writable(path)?;
    fs::write(path, &held.bytes)?;
  }
  if fs::metadata(path)?.permissions() != held.permissions {
    fs::set_permissions(path, held.permissions)?;
  }
  Ok(())
}

/// A folder where no file was goes too, if it is empty.
fn remove(path: &Path) -> io::Result<()> {
  match fs::symlink_metadata(path) {
    Ok(found) if found.is_dir() => {
      let _ = fs::remove_dir(path);
      Ok(())
    }
    Ok(found) => {
      // Windows deletes no read-only file.
      if !found.is_symlink() {
        make_writable(path)?;
      }
      fs::remove_file(path)
    }
    Err(error) if is_missing(&error) => Ok(()),
    Err(error) => Err(error),
  }
}

fn relink(path: &Path, to: &Path) -> io::Result<()> {
  if fs::read_link(path).is_ok_and(|found| found == to) {
    return Ok(());
  }
  remove(path)?;
  symlink(to, path)
}

#[cfg(unix)]
use std::os::unix::fs::symlink;
#[cfg(windows)]
use std::os::windows::fs::symlink_file as symlink;

/// An install can leave a file read-only, which undo has to replace.
fn make_writable(path: &Path) -> io::Result<()> {
  match fs::metadata(path) {
    Ok(found) if found.permissions().readonly() => {
      fs::set_permissions(path, writable(found.permissions()))
    }
    _ => Ok(()),
  }
}

#[cfg(unix)]
fn writable(permissions: fs::Permissions) -> fs::Permissions {
  use std::os::unix::fs::PermissionsExt;
  PermissionsExt::from_mode(permissions.mode() | 0o200)
}

#[cfg(windows)]
#[expect(
  clippy::permissions_set_readonly_false,
  reason = "on Windows it only clears the read-only attribute"
)]
fn writable(mut permissions: fs::Permissions) -> fs::Permissions {
  permissions.set_readonly(false);
  permissions
}
