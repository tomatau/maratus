use crate::clients::git;
use crate::commands::init::{InitError, Options};
use crate::config::Config;
use crate::domains::directories;
use crate::utils::files;
use crate::utils::process::Runner;
use crate::utils::terminal::prompt;
use std::path::Path;

/// The source directory, then each directory inside it.
pub fn complete(
  runner: &Runner,
  root: &Path,
  options: &mut Options,
  ask: bool,
  config: &mut Config,
) -> Result<(), InitError> {
  if let Some(src_dir) = options.src_dir.take() {
    config.src_dir = src_dir;
  } else if ask {
    let first = [config.src_dir.as_str(), "."];
    config.src_dir = directory(runner, "Source directory", root, &first)?;
  }
  let source = root.join(&config.src_dir);
  within(runner, &source, options, ask, config)
}

fn within(
  runner: &Runner,
  source: &Path,
  options: &mut Options,
  ask: bool,
  config: &mut Config,
) -> Result<(), InitError> {
  for (flag, title, value) in [
    (
      options.components_dir.take(),
      "Components directory",
      &mut config.components_dir,
    ),
    (options.lib_dir.take(), "Lib directory", &mut config.lib_dir),
    (
      options.theme_dir.take(),
      "Theme directory",
      &mut config.theme_dir,
    ),
  ] {
    if let Some(flag) = flag {
      *value = flag;
    } else if ask {
      *value = directory(runner, title, source, &[value.as_str()])?;
    }
  }
  Ok(())
}

/// Asks for a directory inside `parent`. The first of `first` is the default.
fn directory(
  runner: &Runner,
  title: &'static str,
  parent: &Path,
  first: &[&str],
) -> Result<String, InitError> {
  let existing = files::folders(parent)?;
  let ignored = git::ignored(runner, parent, &existing);
  let offered = directories::offered(first, existing, &ignored);
  let answer = prompt::text(title, first[0], move |typed| {
    directories::matching(&offered, typed)
  })?;

  Ok(match answer.trim() {
    "" => first[0].to_owned(),
    name => name.to_owned(),
  })
}
