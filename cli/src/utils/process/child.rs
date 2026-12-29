//! Runs a child to its end, unless an interrupt stops it first.

#[cfg_attr(unix, path = "child/unix.rs")]
#[cfg_attr(windows, path = "child/windows.rs")]
mod platform;

use crate::utils::interrupt::{self, Interrupted};
use std::io::{self, Read};
use std::process::{Child, Command, Output, Stdio};
use std::thread::{self, JoinHandle};
use std::time::Duration;

const POLL: Duration = Duration::from_millis(10);

pub fn output(mut command: Command) -> io::Result<Output> {
  interrupt::check().map_err(io::Error::other)?;
  command
    .stdin(Stdio::null())
    .stdout(Stdio::piped())
    .stderr(Stdio::piped());
  let tree = platform::Tree::isolate(&mut command);
  let mut child = command.spawn()?;
  // Read while waiting, so that a full pipe cannot block the child.
  let stdout = drain(child.stdout.take());
  let stderr = drain(child.stderr.take());
  let status = wait(&mut child, tree, [&stdout, &stderr])?;
  Ok(Output {
    status,
    stdout: collect(stdout)?,
    stderr: collect(stderr)?,
  })
}

type Pipe = JoinHandle<io::Result<Vec<u8>>>;

fn wait(
  child: &mut Child,
  tree: platform::Tree,
  pipes: [&Pipe; 2],
) -> io::Result<std::process::ExitStatus> {
  loop {
    let status = child.try_wait()?;
    // A terminal's Ctrl-C reaches the child too, which may already have ended.
    if interrupt::pending() {
      tree.stop(child)?;
      return Err(io::Error::other(Interrupted));
    }
    if let Some(status) = status
      && pipes.iter().all(|pipe| pipe.is_finished())
    {
      return Ok(status);
    }
    thread::sleep(POLL);
  }
}

fn drain(pipe: Option<impl Read + Send + 'static>) -> Pipe {
  thread::spawn(move || {
    let mut bytes = Vec::new();
    if let Some(mut pipe) = pipe {
      pipe.read_to_end(&mut bytes)?;
    }
    Ok(bytes)
  })
}

fn collect(pipe: Pipe) -> io::Result<Vec<u8>> {
  pipe.join().expect("reading a pipe does not panic")
}
