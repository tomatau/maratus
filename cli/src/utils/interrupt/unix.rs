use signal_hook::consts::{SIGHUP, SIGINT, SIGTERM};
use std::io;
use std::sync::Arc;
use std::sync::atomic::AtomicBool;

pub fn watch(
  noted: &Arc<AtomicBool>,
  deadly: &Arc<AtomicBool>,
) -> io::Result<()> {
  for signal in [SIGINT, SIGTERM, SIGHUP] {
    signal_hook::flag::register(signal, Arc::clone(noted))?;
    signal_hook::flag::register_conditional_default(
      signal,
      Arc::clone(deadly),
    )?;
  }
  Ok(())
}
