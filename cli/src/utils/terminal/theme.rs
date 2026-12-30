//! How prompts look: the palette over `inquire`'s own layout.

use super::{colour_disabled, palette};
use inquire::ui::{Color, RenderConfig, StyleSheet, Styled};

const POINTER: &str = "▸";
const CHECKED_BOX: &str = "[x]";
const UNCHECKED_BOX: &str = "[ ]";

/// An answered prompt's value, on the line under its title.
pub fn answer(value: &str) -> String {
  format!("{POINTER} {value}")
}

pub fn render_config() -> RenderConfig<'static> {
  let mut config = shape();
  if colour_disabled() {
    return config;
  }
  config.prompt = colour(palette::TITLE);
  config.help_message = colour(palette::HINT);
  config.default_value = colour(palette::HINT);
  config.text_input = colour(palette::ACTIVE);
  config.answer = colour(palette::ACTIVE);
  config.selected_option = Some(colour(palette::ACTIVE));
  config.highlighted_option_prefix.style = colour(palette::CURSOR);
  config.selected_checkbox.style = colour(palette::CHECKED);
  config.unselected_checkbox.style = colour(palette::UNCHECKED);
  config
}

/// The glyphs and line breaks, which hold without colour too.
fn shape() -> RenderConfig<'static> {
  let mut config = RenderConfig::empty()
    .with_prompt_prefix(Styled::new(""))
    .with_answered_prompt_prefix(Styled::new(""))
    .with_highlighted_option_prefix(Styled::new(POINTER))
    .with_selected_checkbox(Styled::new(CHECKED_BOX))
    .with_unselected_checkbox(Styled::new(UNCHECKED_BOX));
  config.answer_from_new_line = true;
  config
}

fn colour(index: u8) -> StyleSheet {
  StyleSheet::new().with_fg(Color::AnsiValue(index))
}
