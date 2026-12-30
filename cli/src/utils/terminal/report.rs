//! What a command says when it ends, on stdout.

use super::theme::{POINTER, muted, paint};
use super::{colour_disabled, colour_forced, palette};
use anstream::{AutoStream, ColorChoice};
use std::io::Write;

pub fn title(text: &str) -> String {
  paint(palette::TITLE, text)
}

/// The head of a list's entry.
pub fn item(text: &str) -> String {
  pointed(&paint(palette::ACTIVE, text))
}

/// An entry that is only a path.
pub fn path_item(text: &str) -> String {
  pointed(&muted(text))
}

/// A line under an entry.
pub fn detail(text: &str) -> String {
  format!("  {}", muted(&format!("• {text}")))
}

fn pointed(text: &str) -> String {
  format!("{} {text}", paint(palette::CURSOR, POINTER))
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
