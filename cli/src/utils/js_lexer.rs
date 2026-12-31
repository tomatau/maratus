mod literals;

use literals::{closing, skip_template, starts_pattern};

#[derive(Clone, Copy, PartialEq)]
pub enum Token<'a> {
  Word(&'a str),
  Text(&'a str),
  Symbol(u8),
}

/// The code's words, string literals, and symbols.
pub fn tokens(text: &str) -> Vec<Token<'_>> {
  let mut lexer = Lexer {
    text,
    at: 0,
    depth: 0,
    templates: Vec::new(),
    tokens: Vec::new(),
  };
  while lexer.at < text.len() {
    lexer.step();
  }
  lexer.tokens
}

struct Lexer<'a> {
  text: &'a str,
  at: usize,
  depth: i32,
  /// The brace depth at which each open template literal resumes.
  templates: Vec<i32>,
  tokens: Vec<Token<'a>>,
}

impl Lexer<'_> {
  fn step(&mut self) {
    let bytes = self.text.as_bytes();
    let start = self.at;
    self.at += 1;
    match bytes[start] {
      b'/' if bytes.get(self.at) == Some(&b'/') => self.line_comment(start),
      b'/' if bytes.get(self.at) == Some(&b'*') => self.block_comment(),
      quote @ (b'\'' | b'"') => self.string(quote),
      b'/' if starts_pattern(self.tokens.last()) => self.pattern(),
      b'`' => self.template(),
      b'}' if self.templates.last() == Some(&self.depth) => {
        self.templates.pop();
        self.template();
      }
      c if is_word(c) => self.word(start),
      c if c.is_ascii_whitespace() => {}
      c => self.symbol(c),
    }
  }

  fn line_comment(&mut self, start: usize) {
    self.at = self.text[start..]
      .find('\n')
      .map_or(self.text.len(), |end| start + end);
  }

  fn block_comment(&mut self) {
    let at = self.at;
    self.at = self.text[at + 1..]
      .find("*/")
      .map_or(self.text.len(), |end| at + 1 + end + 2);
  }

  /// An unpaired quote, as in JSX text, is only a symbol.
  fn string(&mut self, quote: u8) {
    match closing(self.text.as_bytes(), self.at, quote) {
      Some(end) => {
        self.tokens.push(Token::Text(&self.text[self.at..end]));
        self.at = end + 1;
      }
      None => self.tokens.push(Token::Symbol(quote)),
    }
  }

  fn pattern(&mut self) {
    match closing(self.text.as_bytes(), self.at, b'/') {
      Some(end) => self.at = end + 1,
      None => self.tokens.push(Token::Symbol(b'/')),
    }
  }

  fn template(&mut self) {
    let bytes = self.text.as_bytes();
    self.at = skip_template(bytes, self.at, self.depth, &mut self.templates);
  }

  fn word(&mut self, start: usize) {
    let bytes = self.text.as_bytes();
    while bytes.get(self.at).is_some_and(|&c| is_word(c)) {
      self.at += 1;
    }
    self.tokens.push(Token::Word(&self.text[start..self.at]));
  }

  fn symbol(&mut self, c: u8) {
    match c {
      b'{' => self.depth += 1,
      b'}' => self.depth -= 1,
      _ => {}
    }
    self.tokens.push(Token::Symbol(c));
  }
}

fn is_word(c: u8) -> bool {
  c.is_ascii_alphanumeric() || c == b'_' || c == b'$' || !c.is_ascii()
}
