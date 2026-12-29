//! Starts a process that was created suspended. The standard library keeps no
//! handle to its thread, so this finds it.

use std::io;
use std::mem::{size_of, zeroed};
use std::os::windows::io::{AsRawHandle, FromRawHandle, OwnedHandle};
use std::process::Child;
use windows_sys::Win32::Foundation::INVALID_HANDLE_VALUE;
use windows_sys::Win32::System::Diagnostics::ToolHelp::{
  CreateToolhelp32Snapshot, TH32CS_SNAPTHREAD, THREADENTRY32, Thread32First,
  Thread32Next,
};
use windows_sys::Win32::System::Threading::{
  OpenThread, ResumeThread, THREAD_SUSPEND_RESUME,
};

pub fn resume(child: &Child) -> io::Result<()> {
  let threads = threads()?;
  // SAFETY: the struct is plain numbers.
  let mut entry: THREADENTRY32 = unsafe { zeroed() };
  entry.dwSize = size_of::<THREADENTRY32>() as u32;
  let mut resumed = false;
  // SAFETY: `entry` says its size, and outlives each call.
  let mut found = unsafe { Thread32First(threads.as_raw_handle(), &mut entry) };
  while found != 0 {
    if entry.th32OwnerProcessID == child.id() {
      resume_thread(entry.th32ThreadID)?;
      resumed = true;
    }
    // SAFETY: as above.
    found = unsafe { Thread32Next(threads.as_raw_handle(), &mut entry) };
  }
  if !resumed {
    return Err(io::Error::other("cannot find the thread of a new process"));
  }
  Ok(())
}

/// Every thread on the system, as of now.
fn threads() -> io::Result<OwnedHandle> {
  // SAFETY: takes two numbers.
  let handle = unsafe { CreateToolhelp32Snapshot(TH32CS_SNAPTHREAD, 0) };
  if handle == INVALID_HANDLE_VALUE {
    return Err(io::Error::last_os_error());
  }
  // SAFETY: the handle is new, and nothing else owns it.
  Ok(unsafe { OwnedHandle::from_raw_handle(handle) })
}

fn resume_thread(id: u32) -> io::Result<()> {
  // SAFETY: takes numbers, and returns null on failure.
  let handle = unsafe { OpenThread(THREAD_SUSPEND_RESUME, 0, id) };
  if handle.is_null() {
    return Err(io::Error::last_os_error());
  }
  // SAFETY: the handle is new, and nothing else owns it.
  let thread = unsafe { OwnedHandle::from_raw_handle(handle) };
  // SAFETY: the handle is open while borrowed.
  if unsafe { ResumeThread(thread.as_raw_handle()) } == u32::MAX {
    return Err(io::Error::last_os_error());
  }
  Ok(())
}
