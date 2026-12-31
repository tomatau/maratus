use super::SOURCE_EXTENSIONS;
use crate::utils::js_lexer::{Token, tokens};
use std::path::Path;

pub fn is_source(path: &Path) -> bool {
  path
    .extension()
    .and_then(|ext| ext.to_str())
    .is_some_and(|ext| SOURCE_EXTENSIONS.contains(&ext))
}

pub struct Source {
  pub imports: Vec<String>,
  pub exports_hook: bool,
}

/// Reads what Maratus's own sources import and export. It skips comments, but
/// is no parser: `require` and computed specifiers go unseen.
pub fn inspect(text: &str) -> Source {
  use Token::{Symbol, Text, Word};

  let tokens = tokens(text);
  let mut source = Source {
    imports: Vec::new(),
    exports_hook: false,
  };
  for (index, token) in tokens.iter().enumerate() {
    let rest = &tokens[index + 1..];
    match (token, rest) {
      (Word("from" | "import"), [Text(specifier), ..])
      | (Word("import"), [Symbol(b'('), Text(specifier), ..]) => {
        source.imports.push((*specifier).to_owned());
      }
      (Word("export"), _) => source.exports_hook |= declares_hook(rest),
      _ => {}
    }
  }
  source
}

fn declares_hook(tokens: &[Token<'_>]) -> bool {
  let mut words = tokens.iter().filter(|token| {
    !matches!(
      token,
      Token::Word("default" | "async") | Token::Symbol(b'*')
    )
  });
  let declares = matches!(
    words.next(),
    Some(Token::Word("function" | "const" | "let" | "var"))
  );
  declares && matches!(words.next(), Some(Token::Word(name)) if is_hook(name))
}

fn is_hook(name: &str) -> bool {
  name
    .strip_prefix("use")
    .and_then(|rest| rest.bytes().next())
    .is_some_and(|c| c.is_ascii_uppercase() || c.is_ascii_digit() || c == b'_')
}
