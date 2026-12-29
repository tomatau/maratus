use crate::commands::add::{AddError, gather::Input};
use crate::domains::theme;
use std::path::PathBuf;

pub struct Theme {
  pub path: PathBuf,
  pub seen: Option<String>,
  pub linked: bool,
  pub text: String,
}

/// The theme file with the packages' tokens, when it changes.
pub fn theme(input: &Input) -> Result<Option<Theme>, AddError> {
  let tokens = input
    .packages
    .iter()
    .flat_map(|package| package.theme_tokens.iter().cloned())
    .collect();
  let seen = input.current.theme.as_deref();
  let text = theme::add_tokens(seen, input.config.style, &tokens)
    .map_err(|error| AddError::Theme(input.theme_file.clone(), error))?;
  Ok(text.map(|text| Theme {
    path: input.theme_file.clone(),
    seen: seen.map(str::to_owned),
    linked: input.current.theme_linked,
    text,
  }))
}
