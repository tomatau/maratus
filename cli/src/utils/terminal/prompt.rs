//! Questions in a terminal. Every way out restores the terminal, and `NO_COLOR`
//! turns colour off.

use inquire::autocompletion::Replacement;
use inquire::{Autocomplete, CustomUserError, InquireError, MultiSelect, Select, Text};
use std::fmt;

#[derive(Debug, thiserror::Error)]
pub enum PromptError {
    #[error("cancelled")]
    Cancelled,
    #[error("cannot ask for {title}: {source}")]
    Failed {
        title: &'static str,
        source: InquireError,
    },
}

/// Asks for a line of text. Enter alone takes `default`. `suggest` lists what
/// to offer for the text so far; arrows choose one, and Tab fills it in.
pub fn text(
    title: &'static str,
    default: &str,
    suggest: impl Fn(&str) -> Vec<String> + Clone + 'static,
) -> Result<String, PromptError> {
    Text::new(title)
        .with_default(default)
        .with_autocomplete(Suggestions(suggest))
        .with_help_message("Type a name, or pick one with the arrows")
        .prompt()
        .map_err(|source| failure(title, source))
}

/// Asks for one of `options`. Typing filters them, and Enter does nothing while
/// none match.
pub fn select<T: fmt::Display>(title: &'static str, options: Vec<T>) -> Result<T, PromptError> {
    Select::new(title, options)
        .prompt()
        .map_err(|source| failure(title, source))
}

/// Asks for any number of `options`, in the order listed. Typing filters them.
pub fn multi_select<T: fmt::Display>(
    title: &'static str,
    options: Vec<T>,
) -> Result<Vec<T>, PromptError> {
    MultiSelect::new(title, options)
        .with_help_message("Space toggles, Enter confirms, Esc cancels, type to filter")
        .prompt()
        .map_err(|source| failure(title, source))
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
    fn get_suggestions(&mut self, input: &str) -> Result<Vec<String>, CustomUserError> {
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
