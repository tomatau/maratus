use crate::clients::git;
use crate::commands::init::{InitError, Options};
use crate::config::Config;
use crate::domains::directories;
use crate::utils::files;
use crate::utils::process::Runner;
use crate::utils::terminal::{prompt, prompt::Question};
use std::path::Path;

const SOURCE: Question = Question {
  title: "Source directory",
  hint: "Parent directory for config paths like components and lib.",
};
const COMPONENTS: Question = Question {
  title: "Components directory",
  hint: "Directory under source for generated component files.",
};
const LIB: Question = Question {
  title: "Lib directory",
  hint: "Directory under source for generated shared library files.",
};
const THEME: Question = Question {
  title: "Theme directory",
  hint: "Directory under source for maratus-theme.css.",
};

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
    config.src_dir = directory(runner, SOURCE, root, &first)?;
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
  for (flag, question, value) in [
    (
      options.components_dir.take(),
      COMPONENTS,
      &mut config.components_dir,
    ),
    (options.lib_dir.take(), LIB, &mut config.lib_dir),
    (options.theme_dir.take(), THEME, &mut config.theme_dir),
  ] {
    if let Some(flag) = flag {
      *value = flag;
    } else if ask {
      *value = directory(runner, question, source, &[value.as_str()])?;
    }
  }
  Ok(())
}

/// Asks for a directory inside `parent`. The first of `first` is the default.
fn directory(
  runner: &Runner,
  question: Question,
  parent: &Path,
  first: &[&str],
) -> Result<String, InitError> {
  let existing = files::folders(parent)?;
  let ignored = git::ignored(runner, parent, &existing);
  let offered = directories::offered(first, existing, &ignored);
  let answer = prompt::text(question, first[0], move |typed| {
    directories::matching(&offered, typed)
  })?;

  Ok(match answer.trim() {
    "" => first[0].to_owned(),
    name => name.to_owned(),
  })
}
