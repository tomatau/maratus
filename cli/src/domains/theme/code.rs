//! Reads as much CSS as finding the block and its tokens needs.

use std::collections::BTreeSet;

/// The text with comments blanked and strings filled in, byte for byte, so
/// that neither can look like CSS.
pub fn code_of(text: &str) -> String {
  let mut code = text.as_bytes().to_vec();
  let mut at = 0;
  while at < code.len() {
    let (end, fill) = match code[at] {
      b'/' if code.get(at + 1) == Some(&b'*') => (
        text[at + 2..]
          .find("*/")
          .map_or(code.len(), |end| at + end + 4),
        b' ',
      ),
      quote @ (b'"' | b'\'') => (string_end(&code, at, quote), b'_'),
      _ => {
        at += 1;
        continue;
      }
    };
    code[at..end].fill(fill);
    at = end;
  }
  String::from_utf8(code).expect("whole characters are replaced")
}

/// Past the closing quote, or at the end of an unclosed string's line.
fn string_end(code: &[u8], at: usize, quote: u8) -> usize {
  let mut end = at + 1;
  while end < code.len() && code[end] != quote && code[end] != b'\n' {
    end += if code[end] == b'\\' { 2 } else { 1 };
  }
  (end + 1).min(code.len())
}

pub fn declared(block: &str) -> BTreeSet<&str> {
  block
    .split(['{', ';', '}'])
    .filter_map(|statement| statement.split_once(':'))
    .map(|(name, _)| name.trim())
    .collect()
}
