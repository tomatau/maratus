//! What a command says when it ends, on stdout.

use super::{colour_disabled, colour_forced, palette, theme::paint};
use anstream::{AutoStream, ColorChoice};
use std::io::Write;

pub fn title(text: &str) -> String {
  paint(palette::TITLE, text)
}

/// A closed pipe is no failure: the work is done by now.
pub fn print(text: &str) {
  // Forcing colour would put codes into pipes.
  let choice = if colour_disabled() || colour_forced() {
    ColorChoice::Never
  } else {
    ColorChoice::Auto
  };
  let _ = writeln!(AutoStream::new(std::io::stdout(), choice), "{text}");
}
