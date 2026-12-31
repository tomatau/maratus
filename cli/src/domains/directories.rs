//! Which directories a prompt offers.

use std::collections::HashSet;

/// Left out by name, since outside a repository git ignores nothing.
const DEPENDENCIES: &str = "node_modules";

/// `first`, then the existing directories that are not hidden, ignored, or
/// installed dependencies.
pub fn offered(
  first: &[&str],
  existing: Vec<String>,
  ignored: &HashSet<String>,
) -> Vec<String> {
  let mut offered: Vec<String> =
    first.iter().map(|name| name.to_string()).collect();
  offered.extend(existing.into_iter().filter(|name| {
    !name.starts_with('.')
      && name != DEPENDENCIES
      && !ignored.contains(name)
      && !first.contains(&name.as_str())
  }));
  offered
}

/// The offered directories whose names contain what was typed, in any case.
pub fn matching(offered: &[String], typed: &str) -> Vec<String> {
  let typed = typed.trim().to_lowercase();
  offered
    .iter()
    .filter(|name| name.to_lowercase().contains(&typed))
    .cloned()
    .collect()
}
