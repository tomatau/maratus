//! Questions in a terminal. Every way out restores the terminal.

use super::{cursor::Blinking, theme};
use inquire::autocompletion::Replacement;
use inquire::{
  Autocomplete, CustomUserError, InquireError, MultiSelect, Select, Text,
};
use std::fmt;

/// Its `inquire` message is empty: the heading says what is asked.
const NO_MESSAGE: &str = "";

#[derive(Clone, Copy)]
pub struct Question {
  pub title: &'static str,
  pub hint: &'static str,
}

#[derive(Debug, thiserror::Error)]
pub enum PromptError {
  #[error("cancelled")]
  Cancelled,
  #[error("the \"{title}\" prompt failed: {source}")]
  Failed {
    title: &'static str,
    source: InquireError,
  },
}

/// Asks for a line of text. An empty answer takes `default`. `suggest` lists
/// what to offer for the text so far; arrows choose one, and Tab fills it in.
pub fn text(
  question: Question,
  default: &str,
  suggest: impl Fn(&str) -> Vec<String> + Clone + 'static,
) -> Result<String, PromptError> {
  theme::heading(question.title, question.hint);
  // No `inquire` default, which would move the cursor by its length.
  let placeholder =
    format!("Type to filter or name a folder (default: {default})");
  let filled = |typed: &str| match typed.trim() {
    "" => default.to_owned(),
    name => name.to_owned(),
  };
  let _cursor = Blinking::start();
  Text::new(NO_MESSAGE)
    .with_render_config(theme::render_config())
    .with_placeholder(&placeholder)
    .with_formatter(&filled)
    .with_autocomplete(Suggestions(suggest))
    .with_help_message("↑↓ to pick a folder, Tab to fill it in")
    .prompt()
    .map(|answer| filled(&answer))
    .map_err(|source| failure(question.title, source))
}

/// Asks for one of `options`, with the arrows, from the one at `start`. Typing
/// does nothing.
pub fn select<T: fmt::Display>(
  question: Question,
  options: Vec<T>,
  start: usize,
) -> Result<T, PromptError> {
  theme::heading(question.title, question.hint);
  Select::new(NO_MESSAGE, options)
    .with_render_config(theme::render_config())
    .without_filtering()
    .with_starting_cursor(start)
    .with_help_message("↑↓ to move, enter to select")
    .prompt()
    .map_err(|source| failure(question.title, source))
}

/// Asks for any number of `options`, in the order listed. Typing filters them.
pub fn multi_select<T: fmt::Display>(
  question: Question,
  options: Vec<T>,
) -> Result<Vec<T>, PromptError> {
  theme::heading(question.title, question.hint);
  let _cursor = Blinking::start();
  MultiSelect::new(NO_MESSAGE, options)
    .with_render_config(theme::render_config())
    .without_help_message()
    .prompt()
    .map_err(|source| failure(question.title, source))
}

fn failure(title: &'static str, source: InquireError) -> PromptError {
  match source {
    // Esc, then Ctrl-C.
    InquireError::OperationCanceled | InquireError::OperationInterrupted => {
      PromptError::Cancelled
    }
    source => PromptError::Failed { title, source },
  }
}

#[derive(Clone)]
struct Suggestions<F>(F);

impl<F: Fn(&str) -> Vec<String> + Clone> Autocomplete for Suggestions<F> {
  fn get_suggestions(
    &mut self,
    input: &str,
  ) -> Result<Vec<String>, CustomUserError> {
    Ok((self.0)(input))
  }

  fn get_completion(
    &mut self,
    input: &str,
    highlighted: Option<String>,
  ) -> Result<Replacement, CustomUserError> {
    Ok(highlighted.or_else(|| (self.0)(input).into_iter().next()))
  }
}
