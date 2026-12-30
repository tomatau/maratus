mod check;
mod source;
mod specifiers;
mod tokens;

pub use check::{ImportError, external, internal};
pub use source::{inspect, is_source};
pub use specifiers::is_relative;
pub use tokens::{Token, tokens};

const SOURCE_EXTENSIONS: &[&str] =
  &["ts", "tsx", "js", "jsx", "mjs", "cjs", "mts", "cts"];
