//! Questions in a terminal. Every way out restores the terminal.

use super::theme;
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

/// Asks for a line of text. Enter alone takes `default`. `suggest` lists what
/// to offer for the text so far; arrows choose one, and Tab fills it in.
pub fn text(
  question: Question,
  default: &str,
  suggest: impl Fn(&str) -> Vec<String> + Clone + 'static,
) -> Result<String, PromptError> {
  theme::heading(question.title, question.hint);
  Text::new(NO_MESSAGE)
    .with_render_config(theme::render_config())
    .with_default(default)
    .with_autocomplete(Suggestions(suggest))
    .with_help_message("Type a name, or pick one with the arrows")
    .prompt()
    .map_err(|source| failure(question.title, source))
}

/// Asks for one of `options`. Typing filters them, and Enter does nothing while
/// none match.
pub fn select<T: fmt::Display>(
  question: Question,
  options: Vec<T>,
) -> Result<T, PromptError> {
  theme::heading(question.title, question.hint);
  Select::new(NO_MESSAGE, options)
    .with_render_config(theme::render_config())
    .prompt()
    .map_err(|source| failure(question.title, source))
}

/// Asks for any number of `options`, in the order listed. Typing filters them.
pub fn multi_select<T: fmt::Display>(
  question: Question,
  options: Vec<T>,
) -> Result<Vec<T>, PromptError> {
  theme::heading(question.title, question.hint);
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
