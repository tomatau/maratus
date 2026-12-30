//! The options that have a fixed set of answers.

use crate::commands::init::InitError;
use crate::config::{Layout, Style};
use crate::utils::terminal::prompt;
use std::fmt;

pub fn layout(
  flag: Option<Layout>,
  default: Layout,
  ask: bool,
) -> Result<Layout, InitError> {
  match flag {
    Some(flag) => Ok(flag),
    None if ask => choose(
      "Components layout",
      vec![
        Choice(Layout::Nested, "nested  one directory per component"),
        Choice(Layout::Flat, "flat    files directly in components"),
      ],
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
      "Style mode",
      vec![
        Choice(Style::CssFiles, "css-files     a .css file per component"),
        Choice(
          Style::CssModules,
          "css-modules   a .module.css file per component",
        ),
        Choice(Style::TailwindCss, "tailwind-css  a Tailwind-layered file"),
      ],
    ),
    None => Ok(default),
  }
}

struct Choice<T>(T, &'static str);

impl<T> fmt::Display for Choice<T> {
  fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
    formatter.write_str(self.1)
  }
}

fn choose<T>(
  title: &'static str,
  choices: Vec<Choice<T>>,
) -> Result<T, InitError> {
  Ok(prompt::select(title, choices)?.0)
}
