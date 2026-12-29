//! The options that have a fixed set of answers.

use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::str::FromStr;

#[derive(Debug, Clone, Copy, Deserialize, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum Layout {
  Nested,
  Flat,
}

#[derive(Debug, Clone, Copy, Deserialize, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum FileNaming {
  KebabCase,
  MatchExport,
}

#[derive(Debug, Clone, Copy, Deserialize, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum Style {
  CssFiles,
  CssModules,
  TailwindCss,
}

// So a flag takes the same names as the file.
impl FromStr for Layout {
  type Err = serde_json::Error;

  fn from_str(name: &str) -> Result<Self, Self::Err> {
    Self::deserialize(Value::String(name.into()))
  }
}

impl FromStr for Style {
  type Err = serde_json::Error;

  fn from_str(name: &str) -> Result<Self, Self::Err> {
    Self::deserialize(Value::String(name.into()))
  }
}
