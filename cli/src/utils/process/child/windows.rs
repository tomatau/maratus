//! A child in a job of its own, so that everything it starts stops with it.

#[path = "windows/job.rs"]
mod job;
#[path = "windows/resume.rs"]
mod resume;

use job::Job;
use std::io;
use std::os::windows::process::CommandExt;
use std::process::{Child, Command};
use std::thread;
use std::time::{Duration, Instant};
use windows_sys::Win32::System::Threading::CREATE_SUSPENDED;

/// How long ended processes have to go.
const REAP: Duration = Duration::from_secs(1);

pub struct Tree {
  job: Job,
}

impl Tree {
  /// Starts the child suspended until it is in the job, so that it can start
  /// nothing outside it. Dropping the `Tree` ends whatever is left.
  pub fn spawn(mut command: Command) -> io::Result<(Child, Self)> {
    let job = Job::new()?;
    command.creation_flags(CREATE_SUSPENDED);
    let mut child = command.spawn()?;
    let started = job.assign(&child).and_then(|()| resume::resume(&child));
    if let Err(error) = started {
      let _ = child.kill();
      return Err(error);
    }
    Ok((child, Self { job }))
  }

  /// A `.cmd` shim is `cmd.exe` with the program under it, which may outlive
  /// it, so end the whole job.
  pub fn stop(&self, child: &mut Child) -> io::Result<()> {
    self.job.terminate()?;
    let deadline = Instant::now() + REAP;
    while self.job.runs()? && Instant::now() < deadline {
      thread::sleep(super::POLL);
    }
    child.wait()?;
    Ok(())
  }
}
