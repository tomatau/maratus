//! A Windows job object, which holds a process and all it starts.

use std::io;
use std::mem::{size_of, zeroed};
use std::os::windows::io::{AsRawHandle, FromRawHandle, OwnedHandle};
use std::process::Child;
use std::ptr::null;
use windows_sys::Win32::System::JobObjects::{
  AssignProcessToJobObject, CreateJobObjectW,
  JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE, JOBOBJECT_BASIC_ACCOUNTING_INFORMATION,
  JOBOBJECT_EXTENDED_LIMIT_INFORMATION, JobObjectBasicAccountingInformation,
  JobObjectExtendedLimitInformation, QueryInformationJobObject,
  SetInformationJobObject, TerminateJobObject,
};

/// Closing it ends every process still in it.
pub struct Job(OwnedHandle);

impl Job {
  pub fn new() -> io::Result<Self> {
    // SAFETY: null asks for default security and no name.
    let handle = unsafe { CreateJobObjectW(null(), null()) };
    if handle.is_null() {
      return Err(io::Error::last_os_error());
    }
    // SAFETY: the handle is new, and nothing else owns it.
    let job = Self(unsafe { OwnedHandle::from_raw_handle(handle) });
    job.kill_on_close()?;
    Ok(job)
  }

  fn kill_on_close(&self) -> io::Result<()> {
    // SAFETY: the struct is plain numbers, for which zero means no limit.
    let mut limits: JOBOBJECT_EXTENDED_LIMIT_INFORMATION = unsafe { zeroed() };
    limits.BasicLimitInformation.LimitFlags =
      JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE;
    // SAFETY: the pointer and size are of `limits`, which outlives the call.
    check(unsafe {
      SetInformationJobObject(
        self.0.as_raw_handle(),
        JobObjectExtendedLimitInformation,
        (&raw const limits).cast(),
        size_of::<JOBOBJECT_EXTENDED_LIMIT_INFORMATION>() as u32,
      )
    })
  }

  pub fn assign(&self, child: &Child) -> io::Result<()> {
    // SAFETY: both handles are open while borrowed.
    check(unsafe {
      AssignProcessToJobObject(self.0.as_raw_handle(), child.as_raw_handle())
    })
  }

  pub fn terminate(&self) -> io::Result<()> {
    // SAFETY: the handle is open while borrowed.
    check(unsafe { TerminateJobObject(self.0.as_raw_handle(), 1) })
  }

  /// Whether any process in it is still running.
  pub fn runs(&self) -> io::Result<bool> {
    // SAFETY: the struct is plain numbers.
    let mut counts: JOBOBJECT_BASIC_ACCOUNTING_INFORMATION =
      unsafe { zeroed() };
    // SAFETY: the pointer and size are of `counts`, which the call fills.
    check(unsafe {
      QueryInformationJobObject(
        self.0.as_raw_handle(),
        JobObjectBasicAccountingInformation,
        (&raw mut counts).cast(),
        size_of::<JOBOBJECT_BASIC_ACCOUNTING_INFORMATION>() as u32,
        std::ptr::null_mut(),
      )
    })?;
    Ok(counts.ActiveProcesses > 0)
  }
}

/// Windows says zero for failure.
fn check(result: i32) -> io::Result<()> {
  if result == 0 {
    return Err(io::Error::last_os_error());
  }
  Ok(())
}
