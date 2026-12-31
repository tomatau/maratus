//! The theme file: one block of CSS custom properties, which a project fills
//! in.

mod code;
mod form;
mod insert;

use crate::config::Style;
use form::Form;
use std::collections::BTreeSet;

pub const FILE_NAME: &str = "maratus-theme.css";

#[derive(Debug, thiserror::Error)]
pub enum ThemeError {
  #[error("its braces do not pair")]
  Unpaired,
  #[error("it must contain exactly one {wanted}, and has {found}")]
  Count { wanted: &'static str, found: usize },
}

/// The file's text with the missing tokens added, or `None` when nothing is
/// missing. Every byte already there stays.
pub fn add_tokens(
  existing: Option<&str>,
  style: Style,
  tokens: &BTreeSet<String>,
) -> Result<Option<String>, ThemeError> {
  let form = Form::of(style);
  let created;
  let text = match existing {
    Some(text) => text,
    None if tokens.is_empty() => return Ok(None),
    None => {
      created = form.new_file();
      &created
    }
  };
  let code = code::code_of(text);
  let block = form.block(&code)?;
  let declared = code::declared(&code[block.clone()]);
  let missing: Vec<_> = tokens
    .iter()
    .filter(|token| !declared.contains(token.as_str()))
    .collect();
  if missing.is_empty() {
    return Ok(None);
  }
  let text = insert::insert(text, &code, block.end, form.indent, &missing);
  Ok(Some(text))
}
