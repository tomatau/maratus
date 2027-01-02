//! The options that have a fixed set of answers.

use crate::commands::init::InitError;
use crate::config::{Layout, PackageManager, Style};
use crate::utils::terminal::{muted, prompt, prompt::Question};
use std::fmt;

const LAYOUT: Question = Question {
  title: "Components layout",
  hint: "Choose nested directories per component, or a flat list of files.",
};
const STYLE: Question = Question {
  title: "Style mode",
  hint: "Choose how component styles are installed in your project.",
};
const PACKAGE_MANAGER: Question = Question {
  title: "Package manager",
  hint: "Choose what installs the npm packages that components need.",
};
const MANAGERS: [PackageManager; 5] = [
  PackageManager::Bun,
  PackageManager::Deno,
  PackageManager::Npm,
  PackageManager::Pnpm,
  PackageManager::Yarn,
];

pub fn layout(
  flag: Option<Layout>,
  default: Layout,
  ask: bool,
) -> Result<Layout, InitError> {
  match flag {
    Some(flag) => Ok(flag),
    None if ask => choose(
      LAYOUT,
      vec![
        Choice(Layout::Nested, "nested", "one directory per component"),
        Choice(Layout::Flat, "flat  ", "files directly in components"),
      ],
      0,
    ),
    None => Ok(default),
  }
}

pub fn style(
  flag: Option<Style>,
  default: Style,
  ask: bool,
) -> Result<Style, InitError> {
  match flag {
    Some(flag) => Ok(flag),
    None if ask => choose(
      STYLE,
      vec![
        Choice(Style::CssFiles, "css-files   ", "a .css file per component"),
        Choice(
          Style::CssModules,
          "css-modules ",
          "a .module.css file per component",
        ),
        Choice(
          Style::TailwindCss,
          "tailwind-css",
          "a Tailwind-layered file",
        ),
      ],
      0,
    ),
    None => Ok(default),
  }
}

/// Starts on the one that was `found`, which is the answer when not asking.
pub fn package_manager(
  found: Option<PackageManager>,
  ask: bool,
) -> Result<PackageManager, InitError> {
  if !ask {
    return found.ok_or(InitError::NoPackageManager);
  }
  let start = MANAGERS.iter().position(|one| found == Some(*one));
  let choices = MANAGERS.map(|one| {
    let hint = if found == Some(one) { "detected" } else { "" };
    Choice(one, one.name(), hint)
  });
  choose(PACKAGE_MANAGER, choices.into(), start.unwrap_or_default())
}

/// A value, its label padded to the column, and what it means.
struct Choice<T>(T, &'static str, &'static str);

impl<T> fmt::Display for Choice<T> {
  fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
    write!(formatter, "{}  {}", self.1, muted(self.2))
  }
}

fn choose<T>(
  question: Question,
  choices: Vec<Choice<T>>,
  start: usize,
) -> Result<T, InitError> {
  Ok(prompt::select(question, choices, start)?.0)
}
