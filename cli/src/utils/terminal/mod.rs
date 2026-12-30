mod cursor;
pub mod help;
mod palette;
pub mod progress;
pub mod prompt;
pub mod report;
mod theme;

pub use theme::muted;

use std::io::{IsTerminal, stderr, stdin};

/// Whether someone can answer a prompt. Prompts are drawn on stderr.
pub fn is_interactive() -> bool {
  stdin().is_terminal() && stderr().is_terminal()
}

/// Whether `NO_COLOR` asks for no colour.
#[expect(clippy::disallowed_methods, reason = "this is the terminal")]
fn colour_disabled() -> bool {
  std::env::var_os("NO_COLOR").is_some()
}

#[expect(clippy::disallowed_methods, reason = "this is the terminal")]
fn colour_forced() -> bool {
  std::env::var_os("CLICOLOR_FORCE").is_some()
}
