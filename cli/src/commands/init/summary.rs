//! Says what was saved, and where.

use crate::utils::terminal::{muted, report};
use std::path::Path;

pub fn print(config_file: &Path, saved: &str) {
  let title = report::title("Your config");
  let file = muted(&format!("[{}]", config_file.display()));
  report::print(&format!("\n{title} {file}\n{}", saved.trim_end()));
}
