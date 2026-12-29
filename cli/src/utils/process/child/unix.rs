use std::io::{self, IsTerminal};
use std::os::unix::process::CommandExt;
use std::process::{Child, Command};
use std::thread;
use std::time::{Duration, Instant};

/// How long a child has to stop by itself, and then to go once killed.
const GRACE: Duration = Duration::from_secs(1);

pub struct Tree {
  grouped: bool,
}

impl Tree {
  /// Gives the child a group of its own, so that its own children stop with
  /// it. Not at a terminal, where a child that asks for a password would then
  /// hang, and where Ctrl-C reaches the whole tree anyway.
  pub fn spawn(mut command: Command) -> io::Result<(Child, Self)> {
    let grouped = !io::stdin().is_terminal();
    if grouped {
      command.process_group(0);
    }
    Ok((command.spawn()?, Self { grouped }))
  }

  pub fn stop(&self, child: &mut Child) -> io::Result<()> {
    self.signal(child, libc::SIGTERM)?;
    self.allow_to_end(child)?;
    // Once all have gone, their ids may be another's.
    if self.runs(child)? {
      self.signal(child, libc::SIGKILL)?;
      self.allow_to_end(child)?;
    }
    child.wait()?;
    Ok(())
  }

  /// Waits for the child, and its group, for up to the grace period.
  fn allow_to_end(&self, child: &mut Child) -> io::Result<()> {
    let deadline = Instant::now() + GRACE;
    while self.runs(child)? && Instant::now() < deadline {
      thread::sleep(super::POLL);
    }
    Ok(())
  }

  fn runs(&self, child: &mut Child) -> io::Result<bool> {
    Ok(child.try_wait()?.is_none() || (self.grouped && self.send(child, 0)))
  }

  /// A reaped child's id may be another process's by now, unlike its group's.
  fn signal(&self, child: &mut Child, signal: i32) -> io::Result<()> {
    if self.grouped || child.try_wait()?.is_none() {
      self.send(child, signal);
    }
    Ok(())
  }

  /// Whether there was anything to send to.
  fn send(&self, child: &Child, signal: i32) -> bool {
    let id = child.id() as libc::pid_t;
    let target = if self.grouped { -id } else { id };
    // SAFETY: `kill` takes two numbers, and touches no memory.
    unsafe { libc::kill(target, signal) == 0 }
  }
}
