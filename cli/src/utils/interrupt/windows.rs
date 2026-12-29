use super::{DEADLY, NOTED};
use std::io;
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, Ordering};
use std::thread;
use windows_sys::Win32::System::Console::{
  CTRL_BREAK_EVENT, CTRL_C_EVENT, SetConsoleCtrlHandler,
};
use windows_sys::core::BOOL;

pub fn watch(_: &Arc<AtomicBool>, _: &Arc<AtomicBool>) -> io::Result<()> {
  // SAFETY: `note` only touches an atomic, and parks its own thread.
  let noting = unsafe { SetConsoleCtrlHandler(Some(note), 1) };
  // A shell can start this process with Ctrl-C ignored, handler or not.
  // SAFETY: with no handler, this only clears that setting.
  let heard = unsafe { SetConsoleCtrlHandler(None, 0) };
  if noting == 0 || heard == 0 {
    return Err(io::Error::last_os_error());
  }
  Ok(())
}

unsafe extern "system" fn note(event: u32) -> BOOL {
  if DEADLY.load(Ordering::SeqCst) {
    // Unhandled, so the next handler ends the process.
    return 0;
  }
  NOTED.store(true, Ordering::SeqCst);
  if event != CTRL_C_EVENT && event != CTRL_BREAK_EVENT {
    // Windows ends the process once this returns, when the console closes or
    // the person logs off, so hold it while the main thread undoes.
    loop {
      thread::park();
    }
  }
  1
}
