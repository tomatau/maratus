//! How help looks. `clap` leaves colour out of a stream that is no terminal.

use super::{colour_disabled, colour_forced, palette};
use clap::ColorChoice;
use clap::builder::styling::{Ansi256Color, Style, Styles};

const COMMAND: Style = colour(palette::ACTIVE).bold();
const PLACEHOLDER: Style = colour(palette::HINT);
const HEADING: Style = Style::new().bold();
const NAME: Style = colour(palette::TITLE);

/// `literal` covers command names and flags alike.
pub const STYLES: Styles = Styles::styled()
  .header(HEADING)
  .usage(HEADING)
  .literal(COMMAND)
  .placeholder(PLACEHOLDER);

/// A description that opens with the program's `name`.
pub fn about(name: &str, rest: &str) -> String {
  format!("{NAME}{name}{NAME:#} {rest}")
}

pub fn colour_choice() -> ColorChoice {
  // Forcing colour would put codes into pipes.
  if colour_disabled() || colour_forced() {
    ColorChoice::Never
  } else {
    ColorChoice::Auto
  }
}

const fn colour(index: u8) -> Style {
  Ansi256Color(index).on_default()
}
