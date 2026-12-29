/// Adds the tokens before the brace at `close`.
pub fn insert(
  text: &str,
  code: &str,
  close: usize,
  indent: &str,
  tokens: &[&String],
) -> String {
  let newline = if text.contains("\r\n") { "\r\n" } else { "\n" };
  let declarations: String = tokens
    .iter()
    .map(|token| format!("{indent}{token}: initial;{newline}"))
    .collect();
  let line = code[..close].rfind('\n').map_or(0, |at| at + 1);
  let mut result = text.to_owned();
  if text[line..close].trim().is_empty() {
    result.insert_str(line, &declarations);
  } else {
    result.insert_str(close, &format!("{newline}{declarations}"));
  }
  // A last declaration may leave its `;` out, until another follows it.
  let last = code[..close].trim_end();
  if !last.ends_with([';', '{', '}']) {
    result.insert(last.len(), ';');
  }
  result
}
