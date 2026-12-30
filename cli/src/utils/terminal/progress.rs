//! The step that is running, on a line of stderr that is cleared after it.

use super::muted;
use std::io::{IsTerminal, Write, stderr};
use std::sync::mpsc::{self, RecvTimeoutError, Sender};
use std::thread::{self, JoinHandle};
use std::time::Duration;

const FRAMES: [char; 8] = ['⣾', '⣽', '⣻', '⢿', '⡿', '⣟', '⣯', '⣷'];
const INTERVAL: Duration = Duration::from_millis(80);
/// The frame and its space, then any `^C` that the terminal echoes.
const MARGIN: usize = 6;

#[derive(Clone, Copy)]
pub enum Progress {
  Spinner,
  /// A line per step, which other lines cannot garble.
  Lines,
  Silent,
}

/// A step that is running. Dropping it ends the step.
pub struct Step(Option<(Sender<()>, JoinHandle<()>)>);

impl Progress {
  /// `lines` when others print to stderr while a step runs.
  pub fn new(lines: bool) -> Self {
    match (stderr().is_terminal(), lines) {
      (false, _) => Self::Silent,
      (true, true) => Self::Lines,
      (true, false) => Self::Spinner,
    }
  }

  #[must_use]
  pub fn step(self, label: &'static str) -> Step {
    match self {
      Self::Spinner => Step(Some(spin(label))),
      Self::Lines => {
        // Not `eprintln!`, which panics when a terminal hangs up.
        let _ = writeln!(anstream::stderr(), "{}", muted(label));
        Step(None)
      }
      Self::Silent => Step(None),
    }
  }
}

impl Drop for Step {
  fn drop(&mut self) {
    if let Some((stop, thread)) = self.0.take() {
      drop(stop);
      // It only draws, so there is nothing to pass on.
      let _ = thread.join();
    }
  }
}

/// Draws until the sender goes, then blanks the line. The cursor stays shown,
/// so even a killed process leaves the terminal as it was.
fn spin(label: &'static str) -> (Sender<()>, JoinHandle<()>) {
  let (stop, stopped) = mpsc::channel::<()>();
  let thread = thread::spawn(move || {
    // A terminal that hangs up is no reason to fail.
    let mut line = anstream::stderr();
    for frame in FRAMES.iter().cycle() {
      let _ = write!(line, "\r{frame} {}", muted(label));
      let _ = line.flush();
      if stopped.recv_timeout(INTERVAL) != Err(RecvTimeoutError::Timeout) {
        break;
      }
    }
    // Spaces, so that no console needs to read an escape code.
    let width = label.len() + MARGIN;
    let _ = write!(line, "\r{:width$}\r", "");
    let _ = line.flush();
  });
  (stop, thread)
}
