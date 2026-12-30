use crate::domains::imports::{Token, tokens};

/// JSON with comments and trailing commas, as plain JSON.
pub fn plain_json(text: &str) -> String {
  let mut json = String::new();
  for token in tokens(text) {
    match token {
      Token::Word(word) => json.push_str(word),
      Token::Text(text) => json.extend(["\"", text, "\""]),
      Token::Symbol(symbol) => {
        if matches!(symbol, b'}' | b']') && json.ends_with(',') {
          json.pop();
        }
        json.push(char::from(symbol));
      }
    }
  }
  json
}
