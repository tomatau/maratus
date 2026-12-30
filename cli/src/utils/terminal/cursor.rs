//! A blinking cursor while a line of input is live.

use anstream::AutoStream;
use std::io::{IsTerminal, Write, stderr};

const BLINKING: &[u8] = b"\x1b[1 q";
/// The shape and blink that the person's terminal had.
const THEIRS: &[u8] = b"\x1b[0 q";

/// The cursor blinks until this is dropped.
#[must_use]
pub struct Blinking;

impl Blinking {
  pub fn start() -> Self {
    send(BLINKING);
    Self
  }
}

impl Drop for Blinking {
  fn drop(&mut self) {
    send(THEIRS);
  }
}

/// A terminal that hangs up is no reason to fail.
fn send(code: &[u8]) {
  if stderr().is_terminal() {
    // Not colour, so `NO_COLOR` keeps it. An old Windows console drops it.
    let _ = AutoStream::always(stderr()).write_all(code);
  }
}
