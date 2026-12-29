//! Where the literals that hold no code end.

use super::Token;

/// Where the literal that starts at `at` ends, if it ends on its own line.
pub fn closing(bytes: &[u8], mut at: usize, end: u8) -> Option<usize> {
  let mut in_class = false;
  while let Some(&c) = bytes.get(at) {
    match c {
      b'\\' => at += 1,
      b'\n' => return None,
      b'[' if end == b'/' => in_class = true,
      b']' => in_class = false,
      _ if c == end && !in_class => return Some(at),
      _ => {}
    }
    at += 1;
  }
  None
}

/// Skips template text, up to its end or its next `${`.
pub fn skip_template(
  bytes: &[u8],
  mut at: usize,
  depth: i32,
  templates: &mut Vec<i32>,
) -> usize {
  while let Some(&c) = bytes.get(at) {
    match c {
      b'\\' => at += 1,
      b'`' => return at + 1,
      b'$' if bytes.get(at + 1) == Some(&b'{') => {
        templates.push(depth);
        return at + 2;
      }
      _ => {}
    }
    at += 1;
  }
  at
}

/// Whether a `/` here opens a regular expression, rather than divides or closes
/// a JSX tag.
pub fn starts_pattern(previous: Option<&Token<'_>>) -> bool {
  match previous {
    None => true,
    Some(Token::Symbol(c)) => !matches!(c, b')' | b']' | b'}' | b'<'),
    Some(Token::Word(word)) => matches!(*word, "return" | "typeof" | "case"),
    Some(Token::Text(_)) => false,
  }
}
