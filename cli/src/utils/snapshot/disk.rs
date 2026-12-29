#![expect(
  clippy::disallowed_methods,
  reason = "this is where the CLI puts files back"
)]

//! Changes one path back.

use super::held::{Contents, is_missing};
use std::path::Path;
use std::{fs, io};

/// Leaves an unchanged file alone.
pub fn fill(path: &Path, held: Contents) -> io::Result<()> {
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
pub fn remove(path: &Path) -> io::Result<()> {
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

pub fn relink(path: &Path, to: &Path) -> io::Result<()> {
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
