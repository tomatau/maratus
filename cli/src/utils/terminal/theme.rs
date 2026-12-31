//! How prompts look: a heading of our own over `inquire`'s layout.

use super::{colour_disabled, palette};
use clap::builder::styling::Ansi256Color;
use inquire::ui::{Color, RenderConfig, StyleSheet, Styled};
use std::io::Write;

pub(super) const POINTER: &str = "▸";
/// `inquire` adds a space, so typing starts where option names do.
const LIVE_PREFIX: &str = " ";
const CHECKED_BOX: &str = "[x]";
const UNCHECKED_BOX: &str = "[ ]";

/// The line over a prompt: what it asks for, then why.
pub fn heading(title: &str, hint: &str) {
  // `anstream` readies a Windows console before the first prompt does.
  let title = paint(palette::TITLE, title);
  // Not `eprintln!`, which panics when a terminal hangs up.
  let _ = writeln!(anstream::stderr(), "{title} - {}", muted(hint));
}

/// `inquire` measures and filters an option without these codes.
pub fn muted(text: &str) -> String {
  paint(palette::HINT, text)
}

pub(super) fn paint(index: u8, text: &str) -> String {
  if colour_disabled() {
    return text.to_owned();
  }
  let style = Ansi256Color(index).on_default();
  format!("{style}{text}{style:#}")
}

pub fn render_config() -> RenderConfig<'static> {
  let mut config = shape();
  if colour_disabled() {
    return config;
  }
  config.help_message = colour(palette::HINT);
  config.placeholder = colour(palette::HINT);
  config.text_input = colour(palette::ACTIVE);
  config.answer = colour(palette::ACTIVE);
  config.selected_option = Some(colour(palette::ACTIVE));
  config.answered_prompt_prefix.style = colour(palette::CURSOR);
  config.highlighted_option_prefix.style = colour(palette::CURSOR);
  config.selected_checkbox.style = colour(palette::CHECKED);
  config.unselected_checkbox.style = colour(palette::UNCHECKED);
  config
}

/// The glyphs, which hold without colour too.
fn shape() -> RenderConfig<'static> {
  RenderConfig::empty()
    .with_prompt_prefix(Styled::new(LIVE_PREFIX))
    .with_answered_prompt_prefix(Styled::new(POINTER))
    .with_highlighted_option_prefix(Styled::new(POINTER))
    .with_selected_checkbox(Styled::new(CHECKED_BOX))
    .with_unselected_checkbox(Styled::new(UNCHECKED_BOX))
}

fn colour(index: u8) -> StyleSheet {
  StyleSheet::new().with_fg(Color::AnsiValue(index))
}
