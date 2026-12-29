//! Notes an interrupt, for the code that is running to notice.

#[cfg_attr(unix, path = "interrupt/unix.rs")]
#[cfg_attr(windows, path = "interrupt/windows.rs")]
mod platform;

use std::io;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, LazyLock};

static NOTED: LazyLock<Arc<AtomicBool>> = LazyLock::new(Arc::default);
/// Whether an interrupt may end the process, as it would have.
static DEADLY: LazyLock<Arc<AtomicBool>> = LazyLock::new(Arc::default);

#[derive(Debug, thiserror::Error)]
#[error("interrupted")]
pub struct Interrupted;

/// From here on, an interrupt no longer ends the process.
pub fn watch() -> io::Result<()> {
  platform::watch(LazyLock::force(&NOTED), LazyLock::force(&DEADLY))
}

/// Runs a blocking `wait` that cannot be told to stop, so an interrupt ends the
/// process instead. Hold nothing that would need undoing or removing over it.
/// One noted before now stops it from running.
pub fn ending_the_process<T>(
  wait: impl FnOnce() -> T,
) -> Result<T, Interrupted> {
  let _deadly = Deadly::new();
  // Checked once deadly, so that no interrupt falls between the two.
  check()?;
  Ok(wait())
}

/// Lets an interrupt end the process while it lives.
struct Deadly;

impl Deadly {
  fn new() -> Self {
    DEADLY.store(true, Ordering::SeqCst);
    Self
  }
}

impl Drop for Deadly {
  fn drop(&mut self) {
    DEADLY.store(false, Ordering::SeqCst);
  }
}

pub fn pending() -> bool {
  NOTED.load(Ordering::SeqCst)
}

pub fn check() -> Result<(), Interrupted> {
  if pending() {
    return Err(Interrupted);
  }
  Ok(())
}
